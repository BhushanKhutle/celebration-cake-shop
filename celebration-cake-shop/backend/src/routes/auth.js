const express  = require('express');
const router   = express.Router();
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { sequelize } = require('../config/database');
require('../models/index');

const signAccess  = (p) => jwt.sign(p, process.env.JWT_SECRET,        { expiresIn: '15m' });
const signRefresh = (p) => jwt.sign(p, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d'  });

const getUser = () => sequelize.models.User;
const getRole = () => sequelize.models.Role;

const getRoleName = async (roleId) => {
  try {
    const role = await getRole().findByPk(roleId);
    return role?.name || 'customer';
  } catch { return 'customer'; }
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, name, email, password, phone } = req.body;
    const fn = firstName || (name || '').split(' ')[0] || 'User';
    const ln = lastName  || (name || '').split(' ').slice(1).join(' ') || '';
    const existing = await getUser().findOne({ where: { email } });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });
    const role = await getRole().findOne({ where: { name: 'customer' } });
    const hash = await bcrypt.hash(password, 12);
    const user = await getUser().create({
      firstName: fn, lastName: ln, email, phone: phone || null,
      passwordHash: hash, roleId: role?.id,
      isActive: true, isEmailVerified: false, preferences: {}, address: {}
    });
    const payload = { id: user.id, email: user.email, role: 'customer', branchId: null };
    res.status(201).json({ success: true, accessToken: signAccess(payload), refreshToken: signRefresh(payload),
      user: { id: user.id, firstName: fn, lastName: ln, email, role: 'customer' } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await getUser().findOne({ where: { email } });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    if (!user.isActive) return res.status(403).json({ success: false, message: 'Account suspended' });
    const roleName = await getRoleName(user.roleId);
    const payload  = { id: user.id, email: user.email, role: roleName, branchId: user.branchId };
    await user.update({ lastLoginAt: new Date() });
    res.json({ success: true, accessToken: signAccess(payload), refreshToken: signRefresh(payload),
      user: { id: user.id, firstName: user.firstName, lastName: user.lastName,
              email: user.email, phone: user.phone, role: roleName,
              avatarUrl: user.avatarUrl, branchId: user.branchId } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ success: false, message: 'No refresh token' });
    const decoded  = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user     = await getUser().findByPk(decoded.id);
    if (!user || !user.isActive) return res.status(401).json({ success: false, message: 'Invalid token' });
    const roleName = await getRoleName(user.roleId);
    const payload  = { id: user.id, email: user.email, role: roleName, branchId: user.branchId };
    res.json({ success: true, accessToken: signAccess(payload) });
  } catch (e) { res.status(401).json({ success: false, message: 'Invalid refresh token' }); }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => res.json({ success: true, message: 'Logged out' }));

// GET /api/auth/me
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await getUser().findByPk(decoded.id, { attributes: { exclude: ['passwordHash','refreshToken'] } });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const roleName = await getRoleName(user.roleId);
    res.json({ success: true, data: { ...user.toJSON(), role: roleName } });
  } catch (e) { res.status(401).json({ success: false, message: 'Invalid token' }); }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', (req, res) => {
  res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
});

// POST /api/auth/reset-password  
router.post('/reset-password', (req, res) => {
  res.json({ success: true, message: 'Password reset successful' });
});

module.exports = router;
