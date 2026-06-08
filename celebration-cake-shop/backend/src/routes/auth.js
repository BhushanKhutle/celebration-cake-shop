/**
 * Authentication Routes - JWT + RBAC
 * POST /api/auth/register  - Customer registration
 * POST /api/auth/login     - Login for all roles
 * POST /api/auth/refresh   - Refresh access token
 * POST /api/auth/logout    - Logout
 * POST /api/auth/forgot-password
 * POST /api/auth/reset-password
 * GET  /api/auth/me        - Get current user profile
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const { User, Role, AuditLog } = require('../models');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');
const { sendEmail } = require('../utils/email');

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role?.name, branchId: user.branchId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
  return { accessToken, refreshToken };
};

// ─── REGISTER ─────────────────────────────────────────────────────────────────
/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register new customer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password, phone]
 *             properties:
 *               firstName: { type: string }
 *               lastName:  { type: string }
 *               email:     { type: string, format: email }
 *               phone:     { type: string }
 *               password:  { type: string, minLength: 8 }
 *     responses:
 *       201: { description: Registered successfully }
 *       409: { description: Email already exists }
 */
router.post('/register', [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('phone').isMobilePhone().withMessage('Valid phone number required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { firstName, lastName, email, phone, password } = req.body;

  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) return res.status(409).json({ success: false, message: 'Email already registered' });

  const customerRole = await Role.findOne({ where: { name: 'customer' } });
  const passwordHash = await bcrypt.hash(password, 12);
  const emailVerificationToken = uuidv4();

  const user = await User.create({
    firstName, lastName, email, phone, passwordHash,
    roleId: customerRole.id,
    emailVerificationToken,
  });

  await sendEmail({
    to: email,
    subject: '🎂 Welcome to Celebration Cake Shop! Verify your email',
    template: 'emailVerification',
    data: { firstName, token: emailVerificationToken },
  });

  await AuditLog.create({
    userId: user.id, action: 'USER_REGISTERED',
    resource: 'users', resourceId: user.id,
    ipAddress: req.ip, userAgent: req.headers['user-agent'],
  });

  logger.info(`New user registered: ${email}`);
  res.status(201).json({ success: true, message: 'Registration successful. Please verify your email.' });
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { email, password } = req.body;
  const user = await User.findOne({
    where: { email },
    include: [{ model: Role, as: 'role' }],
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  if (!user.isActive) return res.status(403).json({ success: false, message: 'Account suspended' });

  const { accessToken, refreshToken } = generateTokens(user);
  await user.update({ refreshToken, lastLoginAt: new Date() });

  await AuditLog.create({
    userId: user.id, action: 'USER_LOGIN',
    resource: 'auth', ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.json({
    success: true,
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role?.name,
      avatarUrl: user.avatarUrl,
      branchId: user.branchId,
    },
  });
});

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ success: false, message: 'Refresh token required' });

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findOne({
      where: { id: decoded.id, refreshToken },
      include: [{ model: Role, as: 'role' }],
    });

    if (!user) return res.status(401).json({ success: false, message: 'Invalid refresh token' });

    const tokens = generateTokens(user);
    await user.update({ refreshToken: tokens.refreshToken });

    res.json({ success: true, ...tokens });
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────
router.post('/logout', authenticate, async (req, res) => {
  await User.update({ refreshToken: null }, { where: { id: req.user.id } });
  res.json({ success: true, message: 'Logged out successfully' });
});

// ─── GET CURRENT USER ─────────────────────────────────────────────────────────
router.get('/me', authenticate, async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    include: [{ model: Role, as: 'role' }],
    attributes: { exclude: ['passwordHash', 'refreshToken', 'emailVerificationToken', 'passwordResetToken'] },
  });
  res.json({ success: true, user });
});

// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail(),
], async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ where: { email } });

  // Always respond 200 to prevent email enumeration
  if (user) {
    const resetToken = uuidv4();
    const resetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.update({ passwordResetToken: resetToken, passwordResetExpires: resetExpires });
    await sendEmail({
      to: email,
      subject: '🔑 Password Reset - Celebration Cake Shop',
      template: 'passwordReset',
      data: { firstName: user.firstName, token: resetToken },
    });
  }

  res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
});

// ─── RESET PASSWORD ───────────────────────────────────────────────────────────
router.post('/reset-password', [
  body('token').notEmpty(),
  body('password').isLength({ min: 8 }),
], async (req, res) => {
  const { token, password } = req.body;
  const user = await User.findOne({
    where: { passwordResetToken: token },
  });

  if (!user || user.passwordResetExpires < new Date()) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await user.update({ passwordHash, passwordResetToken: null, passwordResetExpires: null, refreshToken: null });

  res.json({ success: true, message: 'Password reset successful. Please log in.' });
});

module.exports = router;
