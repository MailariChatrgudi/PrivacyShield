// repositories/otp.repo.js
// Parameterised SQL queries for `otp_codes`.

import { query } from '../config/db.js';

export async function invalidateUnused(identifierId) {
  await query(
    'UPDATE otp_codes SET used_at = NOW() WHERE identifier_id = ? AND used_at IS NULL',
    [identifierId]
  );
}

export async function create({ identifierId, codeHash, expiresAt }) {
  const result = await query(
    'INSERT INTO otp_codes (identifier_id, code_hash, expires_at) VALUES (?, ?, ?)',
    [identifierId, codeHash, expiresAt]
  );
  return result.insertId;
}

export async function findLatestActive(identifierId) {
  const rows = await query(
    `SELECT id, identifier_id, code_hash, expires_at, attempts, used_at
     FROM otp_codes
     WHERE identifier_id = ? AND used_at IS NULL
     ORDER BY id DESC
     LIMIT 1`,
    [identifierId]
  );
  return rows[0] || null;
}

export async function incrementAttempts(id) {
  await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [id]);
}
