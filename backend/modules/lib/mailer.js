const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  });

  return transporter;
}

async function sendMail({ to, subject, html, text }) {
  const t = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@suryami.local';

  if (!t) {
    console.log('[mailer] SMTP not configured. Email preview:');
    console.log(`  to: ${to}`);
    console.log(`  subject: ${subject}`);
    console.log(`  text: ${text}`);
    return { previewed: true };
  }

  const info = await t.sendMail({ from, to, subject, html, text });
  return { messageId: info.messageId };
}

async function sendOtpEmail(email, code) {
  const subject = 'Your Suryami password reset code';
  const text = `Your password reset code is ${code}. It expires in 10 minutes. If you didn't request this, ignore this email.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0b0b10;color:#fff;border-radius:12px">
      <h2 style="margin:0 0 12px;font-weight:500">Password reset code</h2>
      <p style="color:#9ca3af;margin:0 0 16px">Use this code to reset your Suryami password.</p>
      <div style="font-size:32px;letter-spacing:8px;font-weight:600;background:#111118;padding:16px;border-radius:8px;text-align:center;color:#06B6D4">${code}</div>
      <p style="color:#6b7280;font-size:12px;margin:16px 0 0">Expires in 10 minutes. If you didn't request this, ignore this email.</p>
    </div>
  `;
  return sendMail({ to: email, subject, html, text });
}

module.exports = { sendMail, sendOtpEmail };
