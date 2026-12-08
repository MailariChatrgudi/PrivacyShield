// utils/mask.js
// Produces display-safe masked strings so raw phone numbers and emails
// are never returned in API responses, logs, or UI screens.

/**
 * Mask a normalised Indian phone ("+919000000001" -> "+91 XXXXX XX001").
 * @param {string} value
 * @returns {string}
 */
export function maskPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  const last3 = digits.slice(-3).padStart(3, 'X');
  return `+91 XXXXX XX${last3}`;
}

/**
 * Mask an email address ("aarav@gmail.com" -> "a***@gmail.com").
 * @param {string} email
 * @returns {string}
 */
export function maskEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0) return '***';

  const local = clean.slice(0, atIndex);
  const domain = clean.slice(atIndex + 1);

  // TODO(student): Improve masking for very short local parts like "a@b.com"
  // (when local.length === 1, showing the single char reveals the whole local part;
  // mask it as "*@domain" instead) and add unit checks in phase4.mjs.
  return `${local[0]}***@${domain}`;
}

/**
 * Mask either a phone or email identifier.
 * @param {'phone'|'email'} type
 * @param {string} value
 * @returns {string}
 */
export function maskIdentifier(type, value) {
  return type === 'phone' ? maskPhone(value) : maskEmail(value);
}
