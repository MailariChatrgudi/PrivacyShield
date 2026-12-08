// repositories/finding.repo.js
// Parameterised SQL queries for `findings`.

import { query } from '../config/db.js';

export async function create({ scanId, identifierId, sourceId, title, maskedSnippet, detailsJson, removable }) {
  await query(
    `INSERT IGNORE INTO findings
      (scan_id, identifier_id, source_id, title, masked_snippet, details_json, removable)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      scanId,
      identifierId,
      sourceId,
      String(title).slice(0, 200),
      String(maskedSnippet).slice(0, 255),
      detailsJson ? JSON.stringify(detailsJson) : null,
      removable ? 1 : 0,
    ]
  );
}

export async function listByScan(scanId) {
  return query(
    `SELECT
       f.id,
       f.scan_id,
       f.source_id,
       f.title,
       f.masked_snippet,
       f.details_json,
       f.removable,
       f.detected_at,
       src.name AS source_name,
       src.type AS source_type,
       rr.id AS request_id,
       rr.status AS request_status
     FROM findings f
     INNER JOIN sources src ON src.id = f.source_id
     LEFT JOIN removal_requests rr ON rr.finding_id = f.id
     WHERE f.scan_id = ?
     ORDER BY f.removable DESC, f.id ASC`,
    [scanId]
  );
}

/**
 * Load selected findings with their source contact_email, encrypted identifier,
 * scan owner user_id, and any existing removal_request ID.
 */
export async function findForRemoval(findingIds) {
  if (!findingIds.length) return [];
  const placeholders = findingIds.map(() => '?').join(', ');
  return query(
    `SELECT
       f.id,
       f.scan_id,
       f.identifier_id,
       f.source_id,
       f.title,
       f.masked_snippet,
       sc.user_id AS scan_user_id,
       src.name AS source_name,
       src.slug AS source_slug,
       src.contact_email,
       mi.type AS identifier_type,
       mi.value_encrypted,
       rr.id AS existing_request_id
     FROM findings f
     INNER JOIN scans sc ON sc.id = f.scan_id
     INNER JOIN sources src ON src.id = f.source_id
     INNER JOIN monitored_identifiers mi ON mi.id = f.identifier_id
     LEFT JOIN removal_requests rr ON rr.finding_id = f.id
     WHERE f.id IN (${placeholders})`,
    findingIds
  );
}
