/**
 * Payment Routes - Stripe integration for online payments
 */
const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { Payment, Order, User } = require('../models');
const { authenticate, auditAction } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * POST /api/payments/create-intent
 * Create Stripe payment intent for an order
 */
router.post('/create-intent', authenticate, async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findByPk(orderId, { include: [User] });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId !== req.user.id) return res.status(403).json({ message: 'Access denied' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Order is not in pending state' });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.totalAmount * 100), // paise/cents
      currency: process.env.CURRENCY || 'inr',
      metadata: { orderId: order.id, orderNumber: order.orderNumber, userId: req.user.id },
      receipt_email: order.User.email,
      description: `Celebration Cake Shop - ${order.orderNumber}`
    });

    // Store payment record
    const [payment] = await Payment.findOrCreate({
      where: { orderId },
      defaults: {
        orderId,
        userId: req.user.id,
        stripePaymentIntentId: paymentIntent.id,
        amount: order.totalAmount,
        currency: paymentIntent.currency,
        status: 'pending',
        method: 'card'
      }
    });

    if (!payment.isNewRecord) {
      await payment.update({ stripePaymentIntentId: paymentIntent.id, status: 'pending' });
    }

    res.json({ clientSecret: paymentIntent.client_secret, paymentId: payment.id });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/payments/webhook
 * Stripe webhook for payment confirmation
 * NOTE: Must be before express.json() middleware — uses raw body
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).json({ message: `Webhook error: ${err.message}` });
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object;
        const payment = await Payment.findOne({ where: { stripePaymentIntentId: intent.id } });
        if (payment) {
          await payment.update({ status: 'completed', paidAt: new Date(), stripeChargeId: intent.latest_charge });
          const order = await Order.findByPk(payment.orderId);
          if (order) await order.update({ status: 'confirmed', paymentStatus: 'paid' });
          logger.info(`Payment succeeded for order ${payment.orderId}`);
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const intent = event.data.object;
        const payment = await Payment.findOne({ where: { stripePaymentIntentId: intent.id } });
        if (payment) {
          await payment.update({ status: 'failed', failureReason: intent.last_payment_error?.message });
          logger.warn(`Payment failed for order ${payment.orderId}: ${intent.last_payment_error?.message}`);
        }
        break;
      }
      case 'charge.refunded': {
        const charge = event.data.object;
        const payment = await Payment.findOne({ where: { stripeChargeId: charge.id } });
        if (payment) {
          await payment.update({ status: 'refunded', refundedAt: new Date() });
          const order = await Order.findByPk(payment.orderId);
          if (order) await order.update({ paymentStatus: 'refunded' });
        }
        break;
      }
    }
    res.json({ received: true });
  } catch (err) {
    logger.error('Webhook processing error:', err);
    res.status(500).json({ message: 'Webhook processing failed' });
  }
});

/**
 * POST /api/payments/:id/refund
 * Initiate refund (admin only)
 */
router.post('/:id/refund',
  authenticate,
  auditAction('REFUND_PAYMENT'),
  async (req, res, next) => {
    try {
      const payment = await Payment.findByPk(req.params.id);
      if (!payment) return res.status(404).json({ message: 'Payment not found' });
      if (payment.status !== 'completed') return res.status(400).json({ message: 'Payment cannot be refunded' });

      const refund = await stripe.refunds.create({
        charge: payment.stripeChargeId,
        amount: req.body.amount ? Math.round(req.body.amount * 100) : undefined,
        reason: req.body.reason || 'requested_by_customer'
      });

      await payment.update({ status: 'refunded', refundId: refund.id, refundedAt: new Date() });
      const order = await Order.findByPk(payment.orderId);
      if (order) await order.update({ paymentStatus: 'refunded' });

      res.json({ message: 'Refund initiated successfully', refund });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/payments/order/:orderId
 * Get payment status for an order
 */
router.get('/order/:orderId', authenticate, async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ where: { orderId: req.params.orderId } });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json(payment);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
