/**
 * Order Routes - Place, track, and manage orders
 */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Op } = require('sequelize');
const { Order, OrderItem, Cake, User, Payment, Delivery, Coupon, sequelize } = require('../models');
const { authenticate, authorize, auditAction } = require('../middleware/auth');
const { sendOrderConfirmationEmail } = require('../utils/email');
const { sendOrderSMS } = require('../utils/sms');
const { generateInvoicePDF } = require('../utils/pdf');
const { uploadToS3 } = require('../utils/storage');
const logger = require('../utils/logger');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// ─── Customer Routes ──────────────────────────────────────────────────────────

/**
 * POST /api/orders
 * Place a new order
 */
router.post('/',
  authenticate,
  upload.fields([{ name: 'customImage', maxCount: 1 }]),
  async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
      const {
        items, deliveryAddress, deliveryDate, deliveryTimeSlot,
        cakeMessage, couponCode, specialInstructions, branchId
      } = req.body;

      const parsedItems = JSON.parse(items);

      // Validate cakes and calculate total
      let subtotal = 0;
      const orderItems = [];
      for (const item of parsedItems) {
        const cake = await Cake.findByPk(item.cakeId, { transaction: t });
        if (!cake || !cake.isActive) {
          await t.rollback();
          return res.status(400).json({ message: `Cake ${item.cakeId} not available` });
        }
        const unitPrice = parseFloat(cake.price) * (parseFloat(item.weight) || 1);
        subtotal += unitPrice * item.quantity;
        orderItems.push({
          cakeId: item.cakeId,
          quantity: item.quantity,
          weight: item.weight || 1,
          flavor: item.flavor,
          shape: item.shape,
          theme: item.theme,
          cakeMessage: item.cakeMessage || cakeMessage,
          unitPrice,
          totalPrice: unitPrice * item.quantity,
          customizations: item.customizations || {}
        });
      }

      // Apply coupon
      let discount = 0;
      let couponId = null;
      if (couponCode) {
        const coupon = await Coupon.findOne({
          where: {
            code: couponCode.toUpperCase(),
            isActive: true,
            expiresAt: { [Op.gt]: new Date() },
            [Op.or]: [{ usageLimit: null }, { usageCount: { [Op.lt]: sequelize.col('usageLimit') } }]
          },
          transaction: t
        });
        if (!coupon) {
          await t.rollback();
          return res.status(400).json({ message: 'Invalid or expired coupon code' });
        }
        discount = coupon.type === 'percentage'
          ? (subtotal * coupon.value) / 100
          : Math.min(coupon.value, subtotal);
        discount = Math.min(discount, coupon.maxDiscount || discount);
        couponId = coupon.id;
        await coupon.increment('usageCount', { transaction: t });
      }

      // Upload custom image if provided
      let customImageUrl = null;
      if (req.files?.customImage?.[0]) {
        customImageUrl = await uploadToS3(req.files.customImage[0], 'custom-orders');
      }

      const deliveryFee = parseFloat(req.body.deliveryFee || 0);
      const totalAmount = subtotal - discount + deliveryFee;

      // Create order
      const order = await Order.create({
        userId: req.user.id,
        branchId: branchId || null,
        couponId,
        subtotal,
        discount,
        deliveryFee,
        totalAmount,
        deliveryAddress: JSON.parse(deliveryAddress),
        deliveryDate: new Date(deliveryDate),
        deliveryTimeSlot,
        specialInstructions,
        customImageUrl,
        status: 'pending',
        orderNumber: `CCK-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`
      }, { transaction: t });

      // Create order items
      await OrderItem.bulkCreate(
        orderItems.map(i => ({ ...i, orderId: order.id })),
        { transaction: t }
      );

      await t.commit();

      // Async notifications (non-blocking)
      const populatedOrder = await Order.findByPk(order.id, {
        include: [{ model: OrderItem, include: [Cake] }, { model: User, attributes: ['email', 'phone', 'firstName'] }]
      });

      sendOrderConfirmationEmail(populatedOrder).catch(e => logger.error('Email error:', e));
      sendOrderSMS(populatedOrder).catch(e => logger.error('SMS error:', e));

      logger.info(`Order created: ${order.orderNumber} by user ${req.user.id}`);
      res.status(201).json({ order: populatedOrder, message: 'Order placed successfully!' });
    } catch (err) {
      await t.rollback();
      next(err);
    }
  }
);

/**
 * GET /api/orders/my-orders
 * Customer's own orders
 */
router.get('/my-orders', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const where = { userId: req.user.id };
    if (status) where.status = status;

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, include: [{ model: Cake, attributes: ['id', 'name', 'images'] }] },
        { model: Delivery, attributes: ['status', 'estimatedDelivery', 'trackingUrl'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ orders: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/:id
 * Order detail (customer sees own, admin sees any)
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        { model: OrderItem, include: [Cake] },
        { model: User, attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: Payment },
        { model: Delivery }
      ]
    });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Authorization: customer can only view own orders
    if (req.user.role === 'customer' && order.userId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/:id/invoice
 * Download PDF invoice
 */
router.get('/:id/invoice', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, include: [Cake] }, User]
    });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (req.user.role === 'customer' && order.userId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const pdfBuffer = await generateInvoicePDF(order);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.orderNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders/:id/cancel
 * Customer cancels order (only if pending/confirmed)
 */
router.post('/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId !== req.user.id) return res.status(403).json({ message: 'Access denied' });
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ message: 'Order cannot be cancelled at this stage' });
    }
    await order.update({ status: 'cancelled', cancellationReason: req.body.reason });
    res.json({ message: 'Order cancelled successfully', order });
  } catch (err) {
    next(err);
  }
});

// ─── Admin Routes ─────────────────────────────────────────────────────────────

/**
 * GET /api/orders
 * All orders (admin)
 */
router.get('/', authenticate, authorize('admin', 'super_admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, search, branchId, from, to } = req.query;
    const where = {};
    if (status) where.status = status;
    if (branchId) where.branchId = branchId;
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt[Op.gte] = new Date(from);
      if (to) where.createdAt[Op.lte] = new Date(to);
    }
    if (search) {
      where[Op.or] = [
        { orderNumber: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: Delivery, attributes: ['status', 'driverId', 'estimatedDelivery'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ orders: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/orders/:id/status
 * Update order status (admin)
 */
router.patch('/:id/status',
  authenticate,
  authorize('admin', 'super_admin'),
  auditAction('UPDATE_ORDER_STATUS'),
  async (req, res, next) => {
    try {
      const { status, note } = req.body;
      const validStatuses = ['confirmed', 'preparing', 'baking', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status', validStatuses });
      }

      const order = await Order.findByPk(req.params.id, { include: [User] });
      if (!order) return res.status(404).json({ message: 'Order not found' });

      await order.update({ status, adminNote: note });

      // Notify customer
      sendOrderSMS({ ...order.toJSON(), statusNote: note }).catch(e => logger.error('SMS error:', e));

      logger.info(`Order ${order.orderNumber} status updated to ${status} by admin ${req.user.id}`);
      res.json(order);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/orders/:id/assign-delivery
 * Assign delivery staff to order (admin)
 */
router.patch('/:id/assign-delivery',
  authenticate,
  authorize('admin', 'super_admin'),
  async (req, res, next) => {
    try {
      const { driverId, estimatedDelivery, vehicleInfo } = req.body;
      const [delivery, created] = await Delivery.findOrCreate({
        where: { orderId: req.params.id },
        defaults: { orderId: req.params.id, driverId, estimatedDelivery, vehicleInfo, status: 'assigned' }
      });
      if (!created) await delivery.update({ driverId, estimatedDelivery, vehicleInfo, status: 'assigned' });
      res.json(delivery);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/orders/analytics/summary
 * Daily sales summary (admin)
 */
router.get('/analytics/summary',
  authenticate,
  authorize('admin', 'super_admin'),
  async (req, res, next) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [todayOrders, revenue, statusBreakdown] = await Promise.all([
        Order.count({ where: { createdAt: { [Op.between]: [today, tomorrow] } } }),
        Order.sum('totalAmount', {
          where: { status: 'delivered', createdAt: { [Op.between]: [today, tomorrow] } }
        }),
        Order.findAll({
          attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
          where: { createdAt: { [Op.between]: [today, tomorrow] } },
          group: ['status']
        })
      ]);

      res.json({ date: today, todayOrders, revenue: revenue || 0, statusBreakdown });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
