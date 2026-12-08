// config/mailer.js
// Sends erasure-request emails using:
//   1. Configured SMTP (if SMTP_HOST + SMTP_USER are set in .env), else
//   2. Nodemailer Ethereal test account in development (captures preview URLs), else
//   3. Nodemailer jsonTransport fallback if offline or in test mode (previewUrl = null).
// Never logs email bodies or raw identifiers.

import nodemailer from 'nodemailer';
import { env } from './env.js';

let cachedTransporter = null;
let usingEthereal = false;

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  // 1. Explicit SMTP config
  if (env.smtp.host && env.smtp.user) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port || 587,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
    return cachedTransporter;
  }

  // 2. Offline / test fallback
  if (env.nodeEnv === 'test' || process.env.MAIL_MODE === 'json') {
    cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
    return cachedTransporter;
  }

  // 3. Try creating an Ethereal test inbox for dev demos; fall back to jsonTransport if offline
  try {
    const account = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    });
    usingEthereal = true;
    console.log(`[mailer] Ethereal test inbox ready (${account.user})`);
    return cachedTransporter;
  } catch (err) {
    console.warn('[mailer] Ethereal unavailable, using offline jsonTransport:', err.message);
    cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
    return cachedTransporter;
  }
}

/**
 * Send one email. Never logs body or sensitive identifiers.
 * Set MAIL_MODE=fail in test environments to simulate an SMTP outage.
 * @param {{ to: string, subject: string, text: string, html: string }} msg
 */
export async function sendMail({ to, subject, text, html }) {
  if (process.env.MAIL_MODE === 'fail') {
    throw new Error('Simulated SMTP delivery failure');
  }

  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) || null : null;
  console.log(
    `[mailer] Sent "${subject}" -> ${to} (messageId=${info.messageId}${previewUrl ? `, preview=${previewUrl}` : ''})`
  );

  return {
    messageId: info.messageId || null,
    previewUrl,
  };
}
