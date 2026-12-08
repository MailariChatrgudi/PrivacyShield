// services/dashboard.service.js
// Aggregates dashboard counts in SQL using conditional SUMs, scoped strictly to userId.

import { query } from '../config/db.js';

/** Return summary counts and the 5 most recent removal requests for one user. */
export async function getSummary(userId) {
  const [idRows, scanRows, expRows, reqRows, recent] = await Promise.all([
    query('SELECT COUNT(*) AS c FROM monitored_identifiers WHERE user_id = ?', [userId]),
    query('SELECT COUNT(*) AS c FROM scans WHERE user_id = ?', [userId]),
    query(
      `SELECT COUNT(f.id) AS c
       FROM findings f
       INNER JOIN scans s ON s.id = f.scan_id
       WHERE s.user_id = ?`,
      [userId]
    ),
    query(
      `SELECT
         COUNT(*) AS tracked,
         COALESCE(SUM(CASE WHEN status = 'removed' THEN 1 ELSE 0 END), 0) AS removed,
         COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
         COALESCE(SUM(CASE WHEN status = 'not_removable' THEN 1 ELSE 0 END), 0) AS notRemovable
       FROM removal_requests
       WHERE user_id = ?`,
      [userId]
    ),
    query(
      `SELECT
         rr.id,
         rr.status,
         rr.created_at AS createdAt,
         src.name AS source,
         f.masked_snippet AS maskedSnippet
       FROM removal_requests rr
       INNER JOIN sources src ON src.id = rr.source_id
       INNER JOIN findings f ON f.id = rr.finding_id
       WHERE rr.user_id = ?
       ORDER BY rr.created_at DESC, rr.id DESC
       LIMIT 5`,
      [userId]
    ),
  ]);

  const reqStats = reqRows[0] || {};
  return {
    identifiers: Number(idRows[0]?.c || 0),
    scans: Number(scanRows[0]?.c || 0),
    exposures: Number(expRows[0]?.c || 0),
    tracked: Number(reqStats.tracked || 0),
    removed: Number(reqStats.removed || 0),
    pending: Number(reqStats.pending || 0),
    notRemovable: Number(reqStats.notRemovable || 0),
    recentRequests: recent,
  };
}
