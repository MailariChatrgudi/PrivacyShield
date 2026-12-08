// repositories/removal.repo.js
// Parameterised SQL queries for `removal_requests`.

import { query } from '../config/db.js';

export async function markEmailSent(id, { subject, messageId, previewUrl }) {
  await query(
    `UPDATE removal_requests
     SET email_subject = ?, email_sent_at = NOW(), email_message_id = ?, email_preview_url = ?
     WHERE id = ?`,
    [subject, messageId, previewUrl, id]
  );
}

export async function listByUser(userId, statusFilter) {
  let sql = `
    SELECT
      rr.id,
      rr.finding_id,
      rr.source_id,
      rr.status,
      rr.email_subject,
      rr.email_sent_at,
      rr.email_preview_url,
      rr.admin_note,
      rr.created_at,
      rr.resolved_at,
      src.name AS source_name,
      src.slug AS source_slug,
      src.type AS source_type,
      f.title AS finding_title,
      f.masked_snippet
    FROM removal_requests rr
    INNER JOIN sources src ON src.id = rr.source_id
    INNER JOIN findings f ON f.id = rr.finding_id
    WHERE rr.user_id = ?
  `;
  const params = [userId];
  if (statusFilter) {
    sql += ' AND rr.status = ?';
    params.push(statusFilter);
  }
  sql += ' ORDER BY rr.created_at DESC, rr.id DESC';
  return query(sql, params);
}

export async function listAllAdmin(statusFilter) {
  let sql = `
    SELECT
      rr.id,
      rr.user_id,
      rr.finding_id,
      rr.source_id,
      rr.status,
      rr.email_subject,
      rr.email_sent_at,
      rr.email_preview_url,
      rr.admin_note,
      rr.created_at,
      rr.resolved_at,
      u.name AS user_name,
      src.name AS source_name,
      src.contact_email AS source_contact_email,
      f.title AS finding_title,
      f.masked_snippet
    FROM removal_requests rr
    INNER JOIN users u ON u.id = rr.user_id
    INNER JOIN sources src ON src.id = rr.source_id
    INNER JOIN findings f ON f.id = rr.finding_id
  `;
  const params = [];
  if (statusFilter) {
    sql += ' WHERE rr.status = ?';
    params.push(statusFilter);
  }
  sql += ' ORDER BY rr.created_at DESC, rr.id DESC';
  return query(sql, params);
}

export async function findById(id) {
  const rows = await query('SELECT * FROM removal_requests WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export async function updateStatusAdmin(id, { status, adminNote }) {
  const resolvedAt = status === 'pending' ? null : new Date();
  await query(
    'UPDATE removal_requests SET status = ?, admin_note = ?, resolved_at = ? WHERE id = ?',
    [status, adminNote || null, resolvedAt, id]
  );
  return findById(id);
}

/** Update status atomically from a partner webhook only while still pending. */
export async function resolveFromWebhook(id, { status, adminNote }) {
  const res = await query(
    `UPDATE removal_requests
     SET status = ?, admin_note = ?, resolved_at = NOW()
     WHERE id = ? AND status = 'pending'`,
    [status, adminNote || null, id]
  );
  return res.affectedRows > 0 ? findById(id) : null;
}
