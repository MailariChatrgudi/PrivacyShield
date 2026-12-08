// middleware/rateLimit.js
// Protects sensitive endpoints (login, OTP, scan) from brute-force or abuse.

import rateLimit from 'express-rate-limit';
import { error as sendError } from '../utils/response.js';

/**
 * Login rate limiter: max 10 attempts per 15 minutes per (IP + email).
 * Keying by IP + email prevents one user's typos or automated tests from locking
 * out everyone else sharing localhost or the same college Wi-Fi NAT.
 */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    return `${req.ip}:${email}`;
  },
  handler: (_req, res) => {
    return sendError(
      res,
      'RATE_LIMITED',
      'Too many login attempts. Please wait 15 minutes and try again.',
      429
    );
  },
});

/** OTP send rate limiter: max 10 resends per 15 minutes per user + identifier. */
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${req.user?.id || 'anon'}:${req.params?.id || ''}`,
  handler: (_req, res) => {
    return sendError(
      res,
      'RATE_LIMITED',
      'Too many OTP requests. Please wait before requesting another code.',
      429
    );
  },
});

/** Scan rate limiter: max 30 scans per 15 minutes per user. */
export const scanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${req.user?.id || 'anon'}`,
  handler: (_req, res) => {
    return sendError(
      res,
      'RATE_LIMITED',
      'Too many scan requests. Please wait a few minutes and try again.',
      429
    );
  },
});
