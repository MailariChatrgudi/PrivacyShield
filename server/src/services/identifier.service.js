// services/identifier.service.js
// Manages adding, listing (masked only), and deleting monitored phone/email identifiers.

import * as identifierRepo from '../repositories/identifier.repo.js';
import { normalizeIdentifier } from '../utils/normalize.js';
import { hmacHash } from '../utils/hash.js';
import { encrypt } from '../utils/crypto.js';
import { maskIdentifier } from '../utils/mask.js';
import { AppError } from '../middleware/error.js';

function toPublicIdentifier(row) {
  return {
    id: row.id,
    type: row.type,
    maskedValue: row.value_masked,
    isVerified: Boolean(row.is_verified),
    verifiedAt: row.verified_at,
    createdAt: row.created_at,
  };
}

/** Return all monitored identifiers for the user (masked values only). */
export async function listIdentifiers(userId) {
  const rows = await identifierRepo.listByUser(userId);
  return rows.map(toPublicIdentifier);
}

/** Normalise, hash, encrypt, mask, and store a new identifier for the user. */
export async function addIdentifier(userId, { type, value }) {
  const normalized = normalizeIdentifier(type, value);
  const valueHash = hmacHash(normalized);
  const valueEncrypted = encrypt(normalized);
  const valueMasked = maskIdentifier(type, normalized);

  const existing = await identifierRepo.findByHash(userId, type, valueHash);
  if (existing) {
    throw new AppError('CONFLICT', 'This identifier is already in your monitored list.', 409);
  }

  // MVP LIMITATION (documented in 05-DATABASE.md):
  // Email identifiers are auto-verified immediately without an email verification link/OTP
  // so users can test XposedOrNot breach scans in the academic demo.
  // Phone numbers always start unverified (0) and require simulated OTP verification.
  const isVerified = type === 'email' ? 1 : 0;

  try {
    const created = await identifierRepo.create({
      userId,
      type,
      valueHash,
      valueEncrypted,
      valueMasked,
      isVerified,
    });
    return toPublicIdentifier(created);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError('CONFLICT', 'This identifier is already in your monitored list.', 409);
    }
    throw err;
  }
}

/** Delete an identifier owned by the user (cascades to OTPs and scans). */
export async function deleteIdentifier(userId, identifierId) {
  const deleted = await identifierRepo.deleteForUser(identifierId, userId);
  if (!deleted) {
    throw new AppError('NOT_FOUND', 'Identifier not found.', 404);
  }
  return { deleted: true };
}
