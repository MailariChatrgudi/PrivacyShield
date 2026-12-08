// repositories/breachCache.repo.js
// Parameterised SQL queries for `breach_cache`.
// Stores XposedOrNot results keyed by email_hash to respect upstream rate limits.

import { query } from '../config/db.js';

export async function findByEmailHash(emailHash) {
  const rows = await query(
    'SELECT id, email_hash, status, response_json, fetched_at FROM breach_cache WHERE email_hash = ? LIMIT 1',
    [emailHash]
  );
  return rows[0] || null;
}

export async function upsert({ emailHash, status, responseJson }) {
  const jsonText = JSON.stringify(responseJson);
  await query(
    `INSERT INTO breach_cache (email_hash, status, response_json, fetched_at)
     VALUES (?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       status = VALUES(status),
       response_json = VALUES(response_json),
       fetched_at = NOW()`,
    [emailHash, status, jsonText]
  );
}
