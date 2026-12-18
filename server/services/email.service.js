const nodemailer = require('nodemailer');

let cachedTransporter = null;

const isSmtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

/**
 * Send a transactional email via configured SMTP transport, or safely no-op in dev fallback mode
 */
const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, mode: 'dev-fallback' };
  }

  const from = process.env.SMTP_FROM || `SkillHire <${process.env.SMTP_USER}>`;
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  return { sent: true, messageId: info.messageId };
};

/**
 * Send password reset link email
 */
const sendPasswordResetEmail = async (toEmail, resetToken) => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

  return sendEmail({
    to: toEmail,
    subject: 'SkillHire Password Reset Request',
    text: `You requested a password reset on SkillHire. Use the link below within 30 minutes:\n\n${resetUrl}\n\nReset token: ${resetToken}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `<p>You requested a password reset on <strong>SkillHire</strong>.</p><p><a href="${resetUrl}">Reset your password</a> (expires in 30 minutes).</p><p>Token: <code>${resetToken}</code></p><p>If you did not request this, you can ignore this message.</p>`,
  });
};

module.exports = {
  isSmtpConfigured,
  sendEmail,
  sendPasswordResetEmail,
};
