let twilioClient = null;

try {
  const twilio = require('twilio');
  if (process.env.TWILIO_SID && process.env.TWILIO_SID !== 'placeholder') {
    twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  }
} catch (e) {
  console.warn('twilio not installed — SMS disabled');
}

const sendSMS = async (to, message) => {
  if (!twilioClient) {
    console.log(`[SMS disabled] To: ${to} | Message: ${message}`);
    return;
  }
  return twilioClient.messages.create({
    body: to,
    from: process.env.TWILIO_FROM,
    to: message,
  });
};

const sendOrderSMS = async (phone, order) => {
  const msg = `Your order #${order.id} status: ${order.status}. Thank you for choosing Celebration Cake Shop!`;
  return sendSMS(phone, msg);
};

module.exports = { sendSMS, sendOrderSMS };
