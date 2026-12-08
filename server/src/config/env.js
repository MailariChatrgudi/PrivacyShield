// config/env.js
// Loads and validates required environment variables.
// The server exits immediately with a clear message if anything is missing,
// so the developer knows exactly what to fix in .env rather than getting a
// cryptic error later (like a null JWT secret).
import 'dotenv/config';

const REQUIRED = [
  'PORT',
  'CLIENT_ORIGIN',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_NAME',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'HASH_PEPPER',
  'ENC_KEY',
];

const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(
    '\n[ExposureGuard] ❌  Missing required environment variables:\n  ' +
      missing.join('\n  ') +
      '\n\nCopy server/.env.example to server/.env and fill them in.\n'
  );
  process.exit(1);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10),
  clientOrigin: process.env.CLIENT_ORIGIN,

  db: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,
  },

  hashPepper: process.env.HASH_PEPPER,
  encKey: process.env.ENC_KEY,

  mockSourcesUrl: process.env.MOCK_SOURCES_URL || 'http://localhost:5001',
  partnerWebhookSecret:
    process.env.PARTNER_WEBHOOK_SECRET || 'dev_partner_webhook_secret_exposureguard',
  partnerNotifySources: (process.env.PARTNER_NOTIFY_SOURCES || 'loan-leads')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  xonBaseUrl: process.env.XON_BASE_URL || 'https://api.xposedornot.com/v1',
  xonCacheHours: parseInt(process.env.XON_CACHE_HOURS || '24', 10),

  smtp: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'ExposureGuard <no-reply@exposureguard.test>',
  },

  consentVersion: process.env.CONSENT_VERSION || '1.0',
  otpTtlMinutes: parseInt(process.env.OTP_TTL_MINUTES || '5', 10),
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD,
};
