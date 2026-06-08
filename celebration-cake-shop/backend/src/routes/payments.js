const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const { sequelize } = require('../config/database');
require('../models/index');

const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ success: false, message: 'Invalid token' }); }
};

// POST /api/payments/create-intent
router.post('/create-intent', auth, async (req, res) => {
  try {
    const Order   = sequelize.models.Order;
    const Payment = sequelize.models.Payment;
    const order   = await Order.findByPk(req.body.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey || stripeKey === 'sk_test_placeholder') {
      // Mock payment intent for testing
      const mockSecret = 'pi_mock_' + Date.now() + '_secret_mock';
      await Payment.create({ orderId: order.id, amount: order.totalAmount, currency: 'inr', status: 'pending', paymentMethod: 'card', stripePaymentIntentId: 'pi_mock_' + Date.now() });
      return res.json({ success: true, data: { clientSecret: mockSecret, amount: order.totalAmount } });
    }
    const stripe = require('stripe')(stripeKey);
    const intent = await stripe.paymentIntents.create({ amount: Math.round(order.totalAmount * 100), currency: 'inr', metadata: { orderId: order.id } });
    await Payment.create({ orderId: order.id, amount: order.totalAmount, currency: 'inr', status: 'pending', paymentMethod: 'card', stripePaymentIntentId: intent.id });
    res.json({ success: true, data: { clientSecret: intent.client_secret, amount: order.totalAmount } });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// POST /api/payments/webhook
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  res.json({ received: true });
});

module.exports = router;
