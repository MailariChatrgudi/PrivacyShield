// repositories/consent.repo.js
// Pure SQL queries for the `consents` table.

import { query } from '../config/db.js';

/**
 * Find a user's consent record for a specific consent version.
 * @param {number} userId
 * @param {string} version
 */
export async function findByUserAndVersion(userId, version) {
  const rows = await query(
    'SELECT id, user_id, consent_version, statement_text, agreed_at FROM consents WHERE user_id = ? AND consent_version = ? LIMIT 1',
    [userId, version]
  );
  return rows[0] || null;
}

/**
 * Record user consent for a given version.
 * Uses INSERT IGNORE to stay idempotent if the user submits twice.
 * @param {{ userId: number, version: string, statementText: string }} data
 */
export async function create({ userId, version, statementText }) {
  await query(
    'INSERT IGNORE INTO consents (user_id, consent_version, statement_text) VALUES (?, ?, ?)',
    [userId, version, statementText]
  );
  return findByUserAndVersion(userId, version);
}
