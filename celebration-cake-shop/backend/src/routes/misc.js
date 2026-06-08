/**
 * Reviews Routes
 */
const express = require('express');
const reviewRouter = express.Router();
const { Review, Cake, Order, OrderItem } = require('../models');
const { authenticate } = require('../middleware/auth');

// POST /api/reviews - submit a review (must have ordered the cake)
reviewRouter.post('/', authenticate, async (req, res, next) => {
  try {
    const { cakeId, orderId, rating, title, comment, images } = req.body;

    // Verify customer ordered this cake
    const orderItem = await OrderItem.findOne({
      where: { cakeId },
      include: [{ association: 'Order', where: { id: orderId, userId: req.user.id, status: 'delivered' } }]
    });
    if (!orderItem) return res.status(403).json({ message: 'You can only review cakes you have received' });

    const existing = await Review.findOne({ where: { userId: req.user.id, cakeId } });
    if (existing) return res.status(409).json({ message: 'You have already reviewed this cake' });

    const review = await Review.create({
      userId: req.user.id, cakeId, orderId, rating, title, comment,
      images: images || [], isApproved: false
    });

    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
});

// GET /api/reviews/cake/:cakeId - reviews for a specific cake
reviewRouter.get('/cake/:cakeId', async (req, res, next) => {
  try {
    const reviews = await Review.findAll({
      where: { cakeId: req.params.cakeId, isApproved: true },
      include: [{ association: 'User', attributes: ['firstName', 'lastName', 'profileImage'] }],
      order: [['createdAt', 'DESC']]
    });
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / (reviews.length || 1);
    res.json({ reviews, averageRating: parseFloat(avg.toFixed(1)), total: reviews.length });
  } catch (err) {
    next(err);
  }
});

// ─── Wishlist Router ──────────────────────────────────────────────────────────

const wishlistRouter = express.Router();
const { Wishlist } = require('../models');

wishlistRouter.use(authenticate);

wishlistRouter.get('/', async (req, res, next) => {
  try {
    const items = await Wishlist.findAll({
      where: { userId: req.user.id },
      include: [{ model: Cake, attributes: ['id', 'name', 'price', 'images', 'category', 'isAvailable'] }]
    });
    res.json(items);
  } catch (err) { next(err); }
});

wishlistRouter.post('/', async (req, res, next) => {
  try {
    const { cakeId } = req.body;
    const [item, created] = await Wishlist.findOrCreate({ where: { userId: req.user.id, cakeId } });
    res.status(created ? 201 : 200).json({ item, message: created ? 'Added to wishlist' : 'Already in wishlist' });
  } catch (err) { next(err); }
});

wishlistRouter.delete('/:cakeId', async (req, res, next) => {
  try {
    await Wishlist.destroy({ where: { userId: req.user.id, cakeId: req.params.cakeId } });
    res.json({ message: 'Removed from wishlist' });
  } catch (err) { next(err); }
});

// ─── Coupon Router ────────────────────────────────────────────────────────────

const couponRouter = express.Router();
const { Coupon } = require('../models');
const { authenticate: auth2, authorize } = require('../middleware/auth');
const { Op } = require('sequelize');

// Validate a coupon
couponRouter.post('/validate', auth2, async (req, res, next) => {
  try {
    const { code, orderAmount } = req.body;
    const coupon = await Coupon.findOne({
      where: {
        code: code.toUpperCase(),
        isActive: true,
        expiresAt: { [Op.gt]: new Date() }
      }
    });
    if (!coupon) return res.status(404).json({ message: 'Invalid or expired coupon' });
    if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
      return res.status(400).json({ message: `Minimum order amount is ₹${coupon.minOrderAmount}` });
    }

    const discount = coupon.type === 'percentage'
      ? Math.min((orderAmount * coupon.value) / 100, coupon.maxDiscount || Infinity)
      : coupon.value;

    res.json({ valid: true, discount: Math.min(discount, orderAmount), coupon: { code: coupon.code, type: coupon.type, value: coupon.value } });
  } catch (err) { next(err); }
});

// Admin CRUD for coupons
couponRouter.get('/', auth2, authorize('admin', 'super_admin'), async (req, res, next) => {
  try {
    const coupons = await Coupon.findAll({ order: [['createdAt', 'DESC']] });
    res.json(coupons);
  } catch (err) { next(err); }
});

couponRouter.post('/', auth2, authorize('admin', 'super_admin'), async (req, res, next) => {
  try {
    const coupon = await Coupon.create({ ...req.body, code: req.body.code.toUpperCase() });
    res.status(201).json(coupon);
  } catch (err) { next(err); }
});

couponRouter.put('/:id', auth2, authorize('admin', 'super_admin'), async (req, res, next) => {
  try {
    const coupon = await Coupon.findByPk(req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
    await coupon.update(req.body);
    res.json(coupon);
  } catch (err) { next(err); }
});

couponRouter.delete('/:id', auth2, authorize('admin', 'super_admin'), async (req, res, next) => {
  try {
    await Coupon.destroy({ where: { id: req.params.id } });
    res.json({ message: 'Coupon deleted' });
  } catch (err) { next(err); }
});

// ─── User Profile Router ──────────────────────────────────────────────────────

const profileRouter = express.Router();
const multer = require('multer');
const { User } = require('../models');
const { uploadToS3 } = require('../utils/storage');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

profileRouter.use(auth2);

profileRouter.get('/', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password', 'refreshToken', 'passwordResetToken'] },
      include: [{ model: require('../models').Role, attributes: ['name', 'permissions'] }]
    });
    res.json(user);
  } catch (err) { next(err); }
});

profileRouter.put('/', async (req, res, next) => {
  try {
    const { firstName, lastName, phone, address, dateOfBirth } = req.body;
    await User.update({ firstName, lastName, phone, address, dateOfBirth }, { where: { id: req.user.id } });
    res.json({ message: 'Profile updated' });
  } catch (err) { next(err); }
});

profileRouter.post('/avatar', upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No image provided' });
    const url = await uploadToS3(req.file, 'avatars');
    await User.update({ profileImage: url }, { where: { id: req.user.id } });
    res.json({ profileImage: url });
  } catch (err) { next(err); }
});

profileRouter.put('/change-password', async (req, res, next) => {
  try {
    const bcrypt = require('bcryptjs');
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) return res.status(400).json({ message: 'Current password is incorrect' });
    await user.update({ password: await bcrypt.hash(newPassword, 12) });
    res.json({ message: 'Password changed successfully' });
  } catch (err) { next(err); }
});

module.exports = { reviewRouter, wishlistRouter, couponRouter, profileRouter };

// Compatibility export — mount all sub-routers on a single router
const { Router } = require('express');
const mainRouter = Router();
mainRouter.use('/reviews',  reviewRouter);
mainRouter.use('/wishlist', wishlistRouter);
mainRouter.use('/coupons',  couponRouter);
mainRouter.use('/profile',  profileRouter);
module.exports = mainRouter;
