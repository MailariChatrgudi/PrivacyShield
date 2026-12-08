// repositories/identifier.repo.js
// Parameterised SQL queries for `monitored_identifiers`.
// Public queries NEVER select value_hash or value_encrypted; only internal
// scan/OTP services call findSecretByIdForUser().

import { query } from '../config/db.js';

export async function listByUser(userId) {
  return query(
    `SELECT id, type, value_masked, is_verified, verified_at, created_at
     FROM monitored_identifiers
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId]
  );
}

export async function findByIdForUser(id, userId) {
  const rows = await query(
    `SELECT id, user_id, type, value_masked, is_verified, verified_at, created_at
     FROM monitored_identifiers
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [id, userId]
  );
  return rows[0] || null;
}

export async function findSecretByIdForUser(id, userId) {
  const rows = await query(
    `SELECT id, user_id, type, value_hash, value_encrypted, value_masked, is_verified
     FROM monitored_identifiers
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [id, userId]
  );
  return rows[0] || null;
}

export async function findByHash(userId, type, valueHash) {
  const rows = await query(
    `SELECT id FROM monitored_identifiers
     WHERE user_id = ? AND type = ? AND value_hash = ?
     LIMIT 1`,
    [userId, type, valueHash]
  );
  return rows[0] || null;
}

export async function create({ userId, type, valueHash, valueEncrypted, valueMasked, isVerified }) {
  const verifiedAt = isVerified ? new Date() : null;
  const result = await query(
    `INSERT INTO monitored_identifiers
      (user_id, type, value_hash, value_encrypted, value_masked, is_verified, verified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, type, valueHash, valueEncrypted, valueMasked, isVerified ? 1 : 0, verifiedAt]
  );
  return findByIdForUser(result.insertId, userId);
}

export async function deleteForUser(id, userId) {
  const result = await query(
    'DELETE FROM monitored_identifiers WHERE id = ? AND user_id = ?',
    [id, userId]
  );
  return result.affectedRows > 0;
}
