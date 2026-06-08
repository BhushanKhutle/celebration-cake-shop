const express = require('express');
const router  = express.Router();
const { Op }  = require('sequelize');
const { sequelize } = require('../config/database');
require('../models/index');

const getCake     = () => sequelize.models.Cake;
const getReview   = () => sequelize.models.Review;
const getInventory = () => sequelize.models.Inventory;

// GET /api/cakes
router.get('/', async (req, res) => {
  try {
    const Cake   = getCake();
    const Review = getReview();
    const { page = 1, limit = 12, search, category, featured, minPrice, maxPrice, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
    const where = {};
    if (search)   where[Op.or] = [{ name: { [Op.iLike]: "%" + search + "%" } }, { description: { [Op.iLike]: "%" + search + "%" } }];
    if (category) where.category   = category;
    if (featured === 'true') where.isFeatured = true;
    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice[Op.gte] = parseFloat(minPrice);
      if (maxPrice) where.basePrice[Op.lte] = parseFloat(maxPrice);
    }
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { count, rows } = await Cake.findAndCountAll({
      where, order: [[sortBy, sortOrder.toUpperCase()]], limit: parseInt(limit), offset,
    });
    res.json({ success: true, data: rows, pagination: { total: count, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(count / parseInt(limit)) } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/cakes/recommendations
router.get('/recommendations', async (req, res) => {
  try {
    const Cake = getCake();
    const cakes = await Cake.findAll({ where: { featured: true }, limit: 4, order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: cakes });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/cakes/:id
router.get('/:id', async (req, res) => {
  try {
    const Cake = getCake();
    const cake = await Cake.findByPk(req.params.id);
    if (!cake) return res.status(404).json({ success: false, message: 'Cake not found' });
    res.json({ success: true, data: cake });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/cakes/:id/reviews
router.get('/:id/reviews', async (req, res) => {
  try {
    const Review = getReview();
    const User   = sequelize.models.User;
    const reviews = await Review.findAll({
      where: { cakeId: req.params.id },
      include: [{ model: User, attributes: ['firstName', 'lastName'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: reviews });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// POST /api/cakes/:id/reviews
router.post('/:id/reviews', async (req, res) => {
  try {
    const Review = getReview();
    const token  = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const jwt    = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const review  = await Review.create({ ...req.body, cakeId: req.params.id, userId: decoded.id });
    res.status(201).json({ success: true, data: review });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// POST /api/cakes (admin)
router.post('/', async (req, res) => {
  try {
    const Cake = getCake();
    const cake = await Cake.create(req.body);
    res.status(201).json({ success: true, data: cake });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// PUT /api/cakes/:id (admin)
router.put('/:id', async (req, res) => {
  try {
    const Cake = getCake();
    await Cake.update(req.body, { where: { id: req.params.id } });
    const cake = await Cake.findByPk(req.params.id);
    res.json({ success: true, data: cake });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// DELETE /api/cakes/:id (admin)
router.delete('/:id', async (req, res) => {
  try {
    const Cake = getCake();
    await Cake.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Cake deleted' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
