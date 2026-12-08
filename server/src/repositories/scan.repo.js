// repositories/scan.repo.js
// Parameterised SQL queries for `scans`.

import { query } from '../config/db.js';

export async function create({ userId, identifierId }) {
  const result = await query(
    "INSERT INTO scans (user_id, identifier_id, status) VALUES (?, ?, 'running')",
    [userId, identifierId]
  );
  return { id: result.insertId };
}

export async function findRunningForIdentifier(identifierId) {
  const rows = await query(
    "SELECT id FROM scans WHERE identifier_id = ? AND status = 'running' LIMIT 1",
    [identifierId]
  );
  return rows[0] || null;
}

export async function complete(scanId, { status, errorMessage = null }) {
  await query(
    'UPDATE scans SET status = ?, error_message = ?, finished_at = NOW() WHERE id = ?',
    [status, errorMessage, scanId]
  );
}

export async function listByUser(userId) {
  return query(
    `SELECT
       s.id,
       s.identifier_id,
       s.status,
       s.error_message,
       s.started_at,
       s.finished_at,
       mi.type AS identifier_type,
       mi.value_masked AS identifier_masked,
       COUNT(f.id) AS findings_count
     FROM scans s
     INNER JOIN monitored_identifiers mi ON mi.id = s.identifier_id
     LEFT JOIN findings f ON f.scan_id = s.id
     WHERE s.user_id = ?
     GROUP BY s.id, s.identifier_id, s.status, s.error_message, s.started_at, s.finished_at, mi.type, mi.value_masked
     ORDER BY s.started_at DESC, s.id DESC`,
    [userId]
  );
}

export async function findByIdForUser(scanId, userId) {
  const rows = await query(
    `SELECT
       s.id,
       s.user_id,
       s.identifier_id,
       s.status,
       s.error_message,
       s.started_at,
       s.finished_at,
       mi.type AS identifier_type,
       mi.value_masked AS identifier_masked
     FROM scans s
     INNER JOIN monitored_identifiers mi ON mi.id = s.identifier_id
     WHERE s.id = ? AND s.user_id = ?
     LIMIT 1`,
    [scanId, userId]
  );
  return rows[0] || null;
}
