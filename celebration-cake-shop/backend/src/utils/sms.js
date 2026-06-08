/**
 * SMS Utility - Twilio
 */
const twilio = require('twilio');
const logger = require('./logger');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

const sendOrderSMS = async (order) => {
  try {
    if (!order.User?.phone) return;
    const messages = {
      pending: `Order ${order.orderNumber} placed! We'll confirm shortly.`,
      confirmed: `Order ${order.orderNumber} confirmed! Preparation begins soon. 🎂`,
      preparing: `Your cake is being prepared! Order ${order.orderNumber}`,
      baking: `Your cake is in the oven! 🔥 Order ${order.orderNumber}`,
      ready: `Your cake is ready for delivery! Order ${order.orderNumber}`,
      out_for_delivery: `Your order is out for delivery! 🚗 Order ${order.orderNumber}`,
      delivered: `Your cake has been delivered! Enjoy! 🎉 Order ${order.orderNumber}`
    };
    const message = messages[order.status] || `Order ${order.orderNumber} status: ${order.status}`;
    await client.messages.create({ body: message, from: process.env.TWILIO_PHONE, to: order.User.phone });
    logger.info(`SMS sent to ${order.User.phone} for order ${order.orderNumber}`);
  } catch (err) {
    logger.error('SMS send error:', err.message);
  }
};

module.exports = { sendOrderSMS };
