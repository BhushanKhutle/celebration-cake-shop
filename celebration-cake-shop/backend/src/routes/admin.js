const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const { sequelize } = require('../config/database');
const { Op }  = require('sequelize');
require('../models/index');

const adminAuth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!['admin', 'super_admin'].includes(decoded.role)) return res.status(403).json({ success: false, message: 'Forbidden' });
    req.user = decoded;
    next();
  } catch { res.status(401).json({ success: false, message: 'Invalid token' }); }
};

// GET /api/admin/dashboard
router.get('/dashboard', adminAuth, async (req, res) => {
  try {
    const Order = sequelize.models.Order;
    const User  = sequelize.models.User;
    const Cake  = sequelize.models.Cake;
    const today = new Date(); today.setHours(0,0,0,0);
    const todayOrders   = await Order.count({ where: { createdAt: { [Op.gte]: today } } });
    const pendingOrders = await Order.count({ where: { status: 'pending' } });
    const totalCustomers = await User.count();
    const recentOrders  = await Order.findAll({ limit: 10, order: [['createdAt', 'DESC']], include: [{ model: sequelize.models.OrderItem }, { model: User, attributes: ['name', 'email'] }] });
    const todayRevResult = await Order.findAll({ where: { createdAt: { [Op.gte]: today }, status: { [Op.notIn]: ['cancelled'] } }, attributes: [[sequelize.fn('SUM', sequelize.col('totalAmount')), 'total']] });
    const todayRevenue = parseFloat(todayRevResult[0]?.dataValues?.total || 0);
    res.json({ success: true, data: { todayOrders, todayRevenue, pendingOrders, totalCustomers, recentOrders, revenueChart: [], ordersChart: [], topCakes: [], lowStock: [] } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/admin/orders
router.get('/orders', adminAuth, async (req, res) => {
  try {
    const Order     = sequelize.models.Order;
    const OrderItem = sequelize.models.OrderItem;
    const User      = sequelize.models.User;
    const { status, page = 1, limit = 20 } = req.query;
    const where = status ? { status } : {};
    const { count, rows } = await Order.findAndCountAll({
      where, limit: parseInt(limit), offset: (parseInt(page)-1)*parseInt(limit),
      order: [['createdAt','DESC']],
      include: [{ model: OrderItem }, { model: User, attributes: ['name','email'] }]
    });
    res.json({ success: true, data: rows, pagination: { total: count, totalPages: Math.ceil(count/parseInt(limit)) } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/admin/inventory
router.get('/inventory', adminAuth, async (req, res) => {
  try {
    const Inventory = sequelize.models.Inventory;
    const Cake      = sequelize.models.Cake;
    const Branch    = sequelize.models.Branch;
    const items = await Inventory.findAll({ include: [{ model: Cake, attributes: ['name'] }, { model: Branch, attributes: ['name'] }] });
    res.json({ success: true, data: items });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// PATCH /api/admin/inventory/:id
router.patch('/inventory/:id', adminAuth, async (req, res) => {
  try {
    const Inventory = sequelize.models.Inventory;
    await Inventory.update({ quantity: req.body.quantity }, { where: { id: req.params.id } });
    res.json({ success: true, message: 'Inventory updated' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/admin/customers
router.get('/customers', adminAuth, async (req, res) => {
  try {
    const User  = sequelize.models.User;
    const Order = sequelize.models.Order;
    const { search } = req.query;
    const where = search ? { [Op.or]: [{ firstName: { [Op.iLike]: '%'+search+'%' } }, { email: { [Op.iLike]: '%'+search+'%' } }] } : {};
    const users = await User.findAll({ where, attributes: { exclude: ['passwordHash','refreshToken'] }, order: [['createdAt','DESC']] });
    res.json({ success: true, data: users });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET /api/admin/deliveries
router.get('/deliveries', adminAuth, async (req, res) => {
  try {
    const Order     = sequelize.models.Order;
    const OrderItem = sequelize.models.OrderItem;
    const User      = sequelize.models.User;
    const Cake      = sequelize.models.Cake;
    const { date }  = req.query;
    const where     = { status: { [Op.in]: ['confirmed','preparing','baking','ready','out_for_delivery'] } };
    if (date) { const d = new Date(date); const next = new Date(d); next.setDate(d.getDate()+1); where.deliveryDate = { [Op.between]: [d, next] }; }
    const orders = await Order.findAll({ where, include: [{ model: User, attributes: ['name','phone'] }, { model: OrderItem, include: [{ model: Cake, attributes: ['name'] }] }], order: [['deliverySlot','ASC']] });
    res.json({ success: true, data: orders });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
