/**
 * Cake Routes - CRUD operations, search, filter, recommendations
 */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Op } = require('sequelize');
const { Cake, Review, Inventory, sequelize } = require('../models');
const { authenticate, authorize, auditAction } = require('../middleware/auth');
const { validateCake } = require('../middleware/validation');
const { uploadToS3, deleteFromS3 } = require('../utils/storage');
const { getAIRecommendations } = require('../utils/aiRecommendations');
const logger = require('../utils/logger');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// ─── Public Routes ───────────────────────────────────────────────────────────

/**
 * GET /api/cakes
 * Browse cakes with filtering, search, pagination
 */
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1, limit = 12, search, category, minPrice, maxPrice,
      flavor, weight, sortBy = 'createdAt', sortOrder = 'DESC', available
    } = req.query;

    const where = { isActive: true };

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { tags: { [Op.contains]: [search.toLowerCase()] } }
      ];
    }
    if (category) where.category = category;
    if (flavor) where.flavors = { [Op.contains]: [flavor] };
    if (weight) where.availableWeights = { [Op.contains]: [parseFloat(weight)] };
    if (available === 'true') where.isAvailable = true;
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) where.price[Op.lte] = parseFloat(maxPrice);
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { count, rows } = await Cake.findAndCountAll({
      where,
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset,
      include: [{ model: Review, attributes: [] }],
      attributes: {
        include: [
          [sequelize.fn('AVG', sequelize.col('Reviews.rating')), 'avgRating'],
          [sequelize.fn('COUNT', sequelize.col('Reviews.id')), 'reviewCount']
        ]
      },
      group: ['Cake.id'],
      subQuery: false
    });

    res.json({
      cakes: rows,
      pagination: {
        total: count.length || count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil((count.length || count) / parseInt(limit))
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/cakes/categories
 * Get all categories with counts
 */
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Cake.findAll({
      attributes: ['category', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      where: { isActive: true },
      group: ['category'],
      order: [['category', 'ASC']]
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/cakes/featured
 * Featured/trending cakes
 */
router.get('/featured', async (req, res, next) => {
  try {
    const cakes = await Cake.findAll({
      where: { isActive: true, isFeatured: true },
      limit: 8,
      order: [['createdAt', 'DESC']]
    });
    res.json(cakes);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/cakes/recommendations
 * AI-based recommendations (requires auth for personalization)
 */
router.get('/recommendations', async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const recommendations = await getAIRecommendations(userId);
    res.json(recommendations);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/cakes/:id
 * Single cake detail with reviews
 */
router.get('/:id', async (req, res, next) => {
  try {
    const cake = await Cake.findByPk(req.params.id, {
      include: [
        {
          model: Review,
          include: [{ association: 'User', attributes: ['id', 'firstName', 'lastName', 'profileImage'] }],
          order: [['createdAt', 'DESC']],
          limit: 10
        }
      ]
    });
    if (!cake) return res.status(404).json({ message: 'Cake not found' });
    res.json(cake);
  } catch (err) {
    next(err);
  }
});

// ─── Protected Routes (Admin+) ────────────────────────────────────────────────

/**
 * POST /api/cakes
 * Create new cake
 */
router.post('/',
  authenticate,
  authorize('admin', 'super_admin'),
  upload.array('images', 5),
  validateCake,
  auditAction('CREATE_CAKE'),
  async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
      const { name, description, category, price, flavors, availableWeights, shapes, themes, customizable } = req.body;

      let imageUrls = [];
      if (req.files && req.files.length > 0) {
        imageUrls = await Promise.all(req.files.map(f => uploadToS3(f, 'cakes')));
      }

      const cake = await Cake.create({
        name, description, category, price: parseFloat(price),
        flavors: JSON.parse(flavors || '[]'),
        availableWeights: JSON.parse(availableWeights || '[]'),
        shapes: JSON.parse(shapes || '[]'),
        themes: JSON.parse(themes || '[]'),
        images: imageUrls,
        customizable: customizable === 'true',
        branchId: req.user.branchId
      }, { transaction: t });

      // Create inventory record
      await Inventory.create({
        cakeId: cake.id,
        branchId: req.user.branchId || null,
        quantity: parseInt(req.body.quantity || 0),
        minThreshold: parseInt(req.body.minThreshold || 5)
      }, { transaction: t });

      await t.commit();
      logger.info(`Cake created: ${cake.id} by user ${req.user.id}`);
      res.status(201).json(cake);
    } catch (err) {
      await t.rollback();
      next(err);
    }
  }
);

/**
 * PUT /api/cakes/:id
 * Update cake
 */
router.put('/:id',
  authenticate,
  authorize('admin', 'super_admin'),
  upload.array('images', 5),
  auditAction('UPDATE_CAKE'),
  async (req, res, next) => {
    try {
      const cake = await Cake.findByPk(req.params.id);
      if (!cake) return res.status(404).json({ message: 'Cake not found' });

      let imageUrls = cake.images;
      if (req.files && req.files.length > 0) {
        // Delete old images from S3
        await Promise.all(cake.images.map(url => deleteFromS3(url)));
        imageUrls = await Promise.all(req.files.map(f => uploadToS3(f, 'cakes')));
      }

      const updates = { ...req.body, images: imageUrls };
      if (updates.flavors) updates.flavors = JSON.parse(updates.flavors);
      if (updates.availableWeights) updates.availableWeights = JSON.parse(updates.availableWeights);
      if (updates.shapes) updates.shapes = JSON.parse(updates.shapes);
      if (updates.themes) updates.themes = JSON.parse(updates.themes);
      if (updates.price) updates.price = parseFloat(updates.price);

      await cake.update(updates);
      res.json(cake);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/cakes/:id
 * Soft delete cake
 */
router.delete('/:id',
  authenticate,
  authorize('admin', 'super_admin'),
  auditAction('DELETE_CAKE'),
  async (req, res, next) => {
    try {
      const cake = await Cake.findByPk(req.params.id);
      if (!cake) return res.status(404).json({ message: 'Cake not found' });
      await cake.update({ isActive: false });
      res.json({ message: 'Cake deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/cakes/:id/toggle-featured
 */
router.patch('/:id/toggle-featured',
  authenticate,
  authorize('admin', 'super_admin'),
  async (req, res, next) => {
    try {
      const cake = await Cake.findByPk(req.params.id);
      if (!cake) return res.status(404).json({ message: 'Cake not found' });
      await cake.update({ isFeatured: !cake.isFeatured });
      res.json({ isFeatured: cake.isFeatured });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
