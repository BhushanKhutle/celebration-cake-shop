/**
 * Email Utility - Nodemailer with HTML templates
 */
const nodemailer = require('nodemailer');
const logger = require('./logger');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

const FROM = `"Celebration Cake Shop" <${process.env.SMTP_USER}>`;

/**
 * Send order confirmation email
 */
const sendOrderConfirmationEmail = async (order) => {
  const itemsHtml = order.OrderItems?.map(item =>
    `<tr>
      <td style="padding:8px">${item.Cake?.name}</td>
      <td style="padding:8px">${item.weight}kg</td>
      <td style="padding:8px">${item.quantity}</td>
      <td style="padding:8px">₹${item.totalPrice.toFixed(2)}</td>
    </tr>`
  ).join('');

  await transporter.sendMail({
    from: FROM,
    to: order.User?.email,
    subject: `Order Confirmed - ${order.orderNumber} 🎂`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff8f0;padding:20px;border-radius:12px">
        <h1 style="color:#d97706;text-align:center">🎂 Celebration Cake Shop</h1>
        <h2>Order Confirmed!</h2>
        <p>Hi ${order.User?.firstName}, your order <strong>${order.orderNumber}</strong> has been placed successfully.</p>
        <table style="width:100%;border-collapse:collapse;background:#fff;border-radius:8px">
          <thead><tr style="background:#d97706;color:#fff">
            <th style="padding:8px">Cake</th><th>Weight</th><th>Qty</th><th>Price</th>
          </tr></thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <div style="margin-top:16px;padding:12px;background:#fff;border-radius:8px">
          <p><strong>Subtotal:</strong> ₹${order.subtotal?.toFixed(2)}</p>
          ${order.discount > 0 ? `<p><strong>Discount:</strong> -₹${order.discount?.toFixed(2)}</p>` : ''}
          <p><strong>Delivery Fee:</strong> ₹${order.deliveryFee?.toFixed(2)}</p>
          <p style="font-size:18px;color:#d97706"><strong>Total: ₹${order.totalAmount?.toFixed(2)}</strong></p>
        </div>
        <p><strong>Delivery Date:</strong> ${new Date(order.deliveryDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <p style="color:#666;font-size:12px;text-align:center">Thank you for choosing Celebration Cake Shop! 🎉</p>
      </div>
    `
  });
  logger.info(`Order confirmation email sent to ${order.User?.email}`);
};

/**
 * Send password reset email
 */
const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  await transporter.sendMail({
    from: FROM,
    to: user.email,
    subject: 'Password Reset - Celebration Cake Shop',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
        <h1 style="color:#d97706">🎂 Celebration Cake Shop</h1>
        <h2>Reset Your Password</h2>
        <p>Hi ${user.firstName}, you requested a password reset.</p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#d97706;color:#fff;text-decoration:none;border-radius:8px">Reset Password</a>
        <p style="color:#666;margin-top:16px">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
      </div>
    `
  });
};

/**
 * Send email verification
 */
const sendVerificationEmail = async (user, token) => {
  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  await transporter.sendMail({
    from: FROM,
    to: user.email,
    subject: 'Verify Your Email - Celebration Cake Shop 🎂',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
        <h1 style="color:#d97706">Welcome to Celebration Cake Shop! 🎂</h1>
        <p>Hi ${user.firstName}, please verify your email address.</p>
        <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#d97706;color:#fff;text-decoration:none;border-radius:8px">Verify Email</a>
      </div>
    `
  });
};

module.exports = { sendOrderConfirmationEmail, sendPasswordResetEmail, sendVerificationEmail };
