/**
 * Admin Routes - Dashboard, inventory, delivery management, reports
 */
const express = require('express');
const router = express.Router();
const { Op, literal } = require('sequelize');
const { Order, User, Cake, Inventory, Delivery, Review, sequelize } = require('../models');
const { authenticate, authorize, auditAction } = require('../middleware/auth');
const logger = require('../utils/logger');

// All admin routes require authentication + admin/super_admin role
router.use(authenticate, authorize('admin', 'super_admin'));

/**
 * GET /api/admin/dashboard
 * Admin dashboard summary
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const branchFilter = req.user.role === 'admin' && req.user.branchId
      ? { branchId: req.user.branchId }
      : {};

    const now = new Date();
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      todayOrders, monthOrders, yearRevenue, pendingOrders,
      totalCakes, lowStockItems, recentOrders, ordersByStatus
    ] = await Promise.all([
      Order.count({ where: { ...branchFilter, createdAt: { [Op.gte]: startOfDay } } }),
      Order.count({ where: { ...branchFilter, createdAt: { [Op.gte]: startOfMonth } } }),
      Order.sum('totalAmount', { where: { ...branchFilter, status: 'delivered', createdAt: { [Op.gte]: startOfYear } } }),
      Order.count({ where: { ...branchFilter, status: { [Op.in]: ['pending', 'confirmed', 'preparing', 'baking', 'ready'] } } }),
      Cake.count({ where: { isActive: true } }),
      Inventory.count({ where: { quantity: { [Op.lt]: literal('"minThreshold"') } } }),
      Order.findAll({
        where: { ...branchFilter },
        include: [{ model: User, attributes: ['firstName', 'lastName'] }],
        order: [['createdAt', 'DESC']],
        limit: 5
      }),
      Order.findAll({
        attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
        where: { ...branchFilter },
        group: ['status']
      })
    ]);

    // Revenue trend (last 7 days)
    const revenueTrend = await sequelize.query(`
      SELECT DATE(created_at) as date, 
             COUNT(*) as orders,
             COALESCE(SUM(CASE WHEN status='delivered' THEN total_amount ELSE 0 END), 0) as revenue
      FROM orders
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `, { type: sequelize.QueryTypes.SELECT });

    res.json({
      stats: { todayOrders, monthOrders, yearRevenue: yearRevenue || 0, pendingOrders, totalCakes, lowStockItems },
      recentOrders,
      ordersByStatus,
      revenueTrend
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/inventory
 * Inventory management
 */
router.get('/inventory', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, lowStock, branchId } = req.query;
    const where = {};
    if (lowStock === 'true') where.quantity = { [Op.lt]: literal('"minThreshold"') };
    if (branchId) where.branchId = branchId;

    const { count, rows } = await Inventory.findAndCountAll({
      where,
      include: [{ model: Cake, attributes: ['id', 'name', 'category', 'images', 'price'] }],
      order: [['quantity', 'ASC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ inventory: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/inventory/:id
 * Update inventory quantity
 */
router.patch('/inventory/:id', auditAction('UPDATE_INVENTORY'), async (req, res, next) => {
  try {
    const item = await Inventory.findByPk(req.params.id);
    if (!item) return res.status(404).json({ message: 'Inventory item not found' });
    await item.update(req.body);
    res.json(item);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/deliveries
 * All deliveries with filters
 */
router.get('/deliveries', async (req, res, next) => {
  try {
    const { date, status, driverId } = req.query;
    const where = {};
    if (status) where.status = status;
    if (driverId) where.driverId = driverId;
    if (date) {
      const d = new Date(date);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      where.estimatedDelivery = { [Op.between]: [d, next] };
    }

    const deliveries = await Delivery.findAll({
      where,
      include: [
        { model: Order, include: [{ model: User, attributes: ['firstName', 'lastName', 'phone'] }] }
      ],
      order: [['estimatedDelivery', 'ASC']]
    });

    res.json(deliveries);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/customers
 * Customer list
 */
router.get('/customers', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const where = { roleId: 3 }; // customer role

    if (search) {
      where[Op.or] = [
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'refreshToken'] },
      include: [{ model: Order, attributes: ['id', 'totalAmount', 'status'] }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ customers: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/reports/sales
 * Sales report with date range
 */
router.get('/reports/sales', async (req, res, next) => {
  try {
    const { from, to, groupBy = 'day' } = req.query;
    const dateFilter = {};
    if (from) dateFilter[Op.gte] = new Date(from);
    if (to) dateFilter[Op.lte] = new Date(to);

    const interval = groupBy === 'month' ? 'month' : groupBy === 'week' ? 'week' : 'day';

    const salesData = await sequelize.query(`
      SELECT 
        DATE_TRUNC('${interval}', created_at) as period,
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status='delivered' THEN 1 END) as completed_orders,
        COALESCE(SUM(CASE WHEN status='delivered' THEN total_amount END), 0) as revenue,
        COALESCE(AVG(CASE WHEN status='delivered' THEN total_amount END), 0) as avg_order_value
      FROM orders
      ${Object.keys(dateFilter).length ? "WHERE created_at BETWEEN :from AND :to" : ""}
      GROUP BY period
      ORDER BY period ASC
    `, {
      replacements: { from: from || '2020-01-01', to: to || new Date() },
      type: sequelize.QueryTypes.SELECT
    });

    // Category breakdown
    const categoryRevenue = await sequelize.query(`
      SELECT c.category, 
             COUNT(oi.id) as units_sold,
             COALESCE(SUM(oi.total_price), 0) as revenue
      FROM order_items oi
      JOIN cakes c ON oi.cake_id = c.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status = 'delivered'
      GROUP BY c.category
      ORDER BY revenue DESC
    `, { type: sequelize.QueryTypes.SELECT });

    res.json({ salesData, categoryRevenue });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/reviews
 * Customer reviews management
 */
router.get('/reviews', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, rating, approved } = req.query;
    const where = {};
    if (rating) where.rating = parseInt(rating);
    if (approved !== undefined) where.isApproved = approved === 'true';

    const { count, rows } = await Review.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['firstName', 'lastName'] },
        { model: Cake, attributes: ['name', 'images'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ reviews: rows, total: count });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/reviews/:id/approve
 */
router.patch('/reviews/:id/approve', async (req, res, next) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    await review.update({ isApproved: req.body.approved !== false });
    res.json(review);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
