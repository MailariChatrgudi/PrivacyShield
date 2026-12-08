// utils/normalize.js
// Canonicalises identifiers before hashing, encrypting, or storing so
// "+91 90000 00001", "09000000001", and "9000000001" all map to "+919000000001".

import { AppError } from '../middleware/error.js';

/**
 * Normalise an Indian mobile number to "+91XXXXXXXXXX".
 * @param {string} raw
 * @returns {string}
 */
export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[\s\-().+]/g, '');
  let tenDigits = digits;

  if (digits.length === 12 && digits.startsWith('91')) {
    tenDigits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    tenDigits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Enter a valid 10-digit Indian mobile number (starting with 6-9).',
      400
    );
  }
  return `+91${tenDigits}`;
}

/**
 * Extract the 10-digit Indian mobile number from "+91XXXXXXXXXX" (for mock-sources query).
 * @param {string} normalizedPhone
 * @returns {string}
 */
export function toTenDigits(normalizedPhone) {
  return String(normalizedPhone).replace(/^\+91/, '');
}

/**
 * Normalise an email address by trimming and lower-casing.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeEmail(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) || clean.length > 190) {
    throw new AppError('VALIDATION_ERROR', 'Enter a valid email address.', 400);
  }
  return clean;
}

/**
 * Normalise either a phone or email identifier.
 * @param {'phone'|'email'} type
 * @param {string} raw
 * @returns {string}
 */
export function normalizeIdentifier(type, raw) {
  if (type === 'phone') return normalizePhone(raw);
  if (type === 'email') return normalizeEmail(raw);
  throw new AppError('VALIDATION_ERROR', 'Identifier type must be phone or email.', 400);
}
