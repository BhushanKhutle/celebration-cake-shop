let transporter = null;

try {
  const nodemailer = require('nodemailer');
  if (process.env.SMTP_USER && process.env.SMTP_USER !== 'placeholder@gmail.com') {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
} catch (e) {
  console.warn('nodemailer not installed — email disabled');
}

const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    console.log(`[Email disabled] To: ${to} | Subject: ${subject}`);
    return;
  }
  return transporter.sendMail({ from: process.env.SMTP_USER, to, subject, html });
};

const sendOrderConfirmationEmail = async (user, order) => sendEmail({
  to: user.email,
  subject: `Order #${order.id} Confirmed — Celebration Cake Shop`,
  html: `<h2>Hi ${user.firstName || user.name},</h2><p>Your order <strong>#${order.id}</strong> has been confirmed!</p><p>Total: ₹${order.totalAmount}</p>`,
});

const sendPasswordResetEmail = async (user, resetUrl) => sendEmail({
  to: user.email,
  subject: 'Password Reset — Celebration Cake Shop',
  html: `<h2>Reset your password</h2><p><a href="${resetUrl}">Click here to reset</a></p><p>Link expires in 1 hour.</p>`,
});

const sendVerificationEmail = async (user, verifyUrl) => sendEmail({
  to: user.email,
  subject: 'Verify your email — Celebration Cake Shop',
  html: `<h2>Welcome ${user.firstName || user.name}!</h2><p><a href="${verifyUrl}">Verify your email</a></p>`,
});

module.exports = { sendEmail, sendOrderConfirmationEmail, sendPasswordResetEmail, sendVerificationEmail };
