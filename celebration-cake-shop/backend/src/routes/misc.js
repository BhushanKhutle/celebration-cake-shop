const express = require('express');
const { authenticate } = require('../middleware/auth');

const reviewRouter   = express.Router();
const wishlistRouter = express.Router();
const couponRouter   = express.Router();
const profileRouter  = express.Router();

// ── Reviews ──────────────────────────────────────────────────────────────────
reviewRouter.get('/:cakeId/reviews', async (req, res) => {
  try {
    const { Review, User } = require('../models/index');
    const reviews = await Review.findAll({
      where: { cakeId: req.params.cakeId },
      include: [{ model: User, attributes: ['firstName', 'lastName'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: reviews });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

reviewRouter.post('/:cakeId/reviews', authenticate, async (req, res) => {
  try {
    const { Review } = require('../models/index');
    const review = await Review.create({ ...req.body, cakeId: req.params.cakeId, userId: req.user.id });
    res.status(201).json({ success: true, data: review });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ── Wishlist ──────────────────────────────────────────────────────────────────
wishlistRouter.get('/', authenticate, async (req, res) => {
  try {
    const { Wishlist, Cake } = require('../models/index');
    const items = await Wishlist.findAll({ where: { userId: req.user.id }, include: [Cake] });
    res.json({ success: true, data: items });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

wishlistRouter.post('/', authenticate, async (req, res) => {
  try {
    const { Wishlist } = require('../models/index');
    const item = await Wishlist.findOrCreate({ where: { userId: req.user.id, cakeId: req.body.cakeId } });
    res.status(201).json({ success: true, data: item[0] });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

wishlistRouter.delete('/:cakeId', authenticate, async (req, res) => {
  try {
    const { Wishlist } = require('../models/index');
    await Wishlist.destroy({ where: { userId: req.user.id, cakeId: req.params.cakeId } });
    res.json({ success: true, message: 'Removed from wishlist' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ── Coupons ───────────────────────────────────────────────────────────────────
couponRouter.post('/validate', async (req, res) => {
  try {
    const { Coupon } = require('../models/index');
    const { Op } = require('sequelize');
    const coupon = await Coupon.findOne({
      where: { code: req.body.code, isActive: true, validUntil: { [Op.gt]: new Date() } }
    });
    if (!coupon) return res.status(400).json({ success: false, message: 'Invalid or expired coupon' });
    if (req.body.orderAmount < coupon.minOrderAmount)
      return res.status(400).json({ success: false, message: "Minimum order amount is Rs." + coupon.minOrderAmount });
    res.json({ success: true, data: { type: coupon.type, value: coupon.value, code: coupon.code } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ── Profile ───────────────────────────────────────────────────────────────────
profileRouter.get('/', authenticate, async (req, res) => {
  try {
    const { User } = require('../models/index');
    const { sequelize } = require('../config/database');
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['passwordHash', 'refreshToken'] },
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const Role = sequelize.models.Role;
    const role = await Role.findByPk(user.roleId, { attributes: ['name'] });
    res.json({ success: true, data: { ...user.toJSON(), role: role?.name || req.user.role } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

profileRouter.put('/', authenticate, async (req, res) => {
  try {
    const { User } = require('../models/index');
    const { name, phone, address } = req.body;
    const [firstName, ...rest] = (name || '').split(' ');
    await User.update({ firstName, lastName: rest.join(' ') || '', phone, address }, { where: { id: req.user.id } });
    res.json({ success: true, message: 'Profile updated' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

profileRouter.post('/change-password', authenticate, async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const { User } = require('../models/index');
    const user = await User.findByPk(req.user.id);
    const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!valid) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    const hash = await bcrypt.hash(req.body.newPassword, 12);
    await user.update({ passwordHash: hash });
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ── Main router ───────────────────────────────────────────────────────────────
const mainRouter = express.Router();
mainRouter.use('/reviews',  reviewRouter);
mainRouter.use('/wishlist', wishlistRouter);
mainRouter.use('/coupons',  couponRouter);
mainRouter.use('/profile',  profileRouter);

module.exports = mainRouter;
