const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  return !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );
}

function createTransport() {
  if (!isSmtpConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

/**
 * Send OTP by email via Nodemailer.
 * Returns { sent: true } or { sent: false, reason }.
 */
async function sendOtpEmail({ to, code, phone }) {
  if (!to || !String(to).includes('@')) {
    return { sent: false, reason: 'No valid email address' };
  }
  if (!isSmtpConfigured()) {
    return { sent: false, reason: 'SMTP not configured' };
  }

  const transport = createTransport();
  const from =
    process.env.SMTP_FROM ||
    `HisaabAI UBL <${process.env.SMTP_USER}>`;

  await transport.sendMail({
    from,
    to: String(to).trim(),
    subject: `${code} is your HisaabAI UBL verification code`,
    text: [
      `Your HisaabAI UBL OTP is ${code}.`,
      ``,
      `Phone: ${phone || 'n/a'}`,
      `This code expires in 5 minutes.`,
      ``,
      `If you did not request this, ignore this email.`,
    ].join('\n'),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#1a1a1a">
        <h2 style="color:#1a4a8a;margin:0 0 12px">HisaabAI UBL</h2>
        <p>Your verification code is:</p>
        <p style="font-size:28px;font-weight:800;letter-spacing:4px;color:#1a4a8a">${code}</p>
        <p>Phone: <strong>${phone || 'n/a'}</strong></p>
        <p style="color:#666">Expires in 5 minutes.</p>
      </div>
    `,
  });

  return { sent: true };
}

module.exports = {
  isSmtpConfigured,
  sendOtpEmail,
};
