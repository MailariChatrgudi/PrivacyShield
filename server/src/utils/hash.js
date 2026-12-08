// utils/hash.js
// Creates a deterministic 64-char HMAC-SHA256 fingerprint using HASH_PEPPER.
// Think of it as a one-way secret fingerprint: we can check duplicates and
// cache keys in MySQL without ever storing or indexing the raw phone/email.

import crypto from 'crypto';
import { env } from '../config/env.js';

/**
 * Compute HMAC-SHA256 hex digest (64 chars).
 * @param {string} value
 * @param {string} [pepper]
 * @returns {string}
 */
export function hmacHash(value, pepper = env.hashPepper) {
  return crypto
    .createHmac('sha256', String(pepper))
    .update(String(value))
    .digest('hex');
}
