// repositories/source.repo.js
// Parameterised SQL queries for `sources` (listing sites and lazily created breach sources).

import { query } from '../config/db.js';

function slugify(name) {
  return (
    String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'breach-source'
  );
}

/**
 * Find or lazily create a `breach` source by breach name.
 * Breach sources start with contact_email = NULL (not removable) unless an admin sets one.
 */
export async function findOrCreateBreachSource(name) {
  const cleanName = String(name).trim().slice(0, 120);
  const slug = slugify(cleanName);

  const existing = await query(
    "SELECT id, name, slug, type, contact_email, is_active FROM sources WHERE type = 'breach' AND slug = ? LIMIT 1",
    [slug]
  );
  if (existing.length > 0) return existing[0];

  await query(
    "INSERT IGNORE INTO sources (name, slug, type, base_url, contact_email, is_active) VALUES (?, ?, 'breach', NULL, NULL, 1)",
    [cleanName, slug]
  );

  const rows = await query(
    "SELECT id, name, slug, type, contact_email, is_active FROM sources WHERE type = 'breach' AND slug = ? LIMIT 1",
    [slug]
  );
  return rows[0];
}

/** Return all active mock listing websites to scan for phone numbers. */
export async function listActiveListingSources() {
  return query(
    "SELECT id, name, slug, type, base_url, contact_email FROM sources WHERE type = 'listing' AND is_active = 1 ORDER BY id ASC"
  );
}

export async function listAll() {
  return query(
    'SELECT id, name, slug, type, base_url, contact_email, is_active, created_at FROM sources ORDER BY type ASC, id ASC'
  );
}

export async function findById(id) {
  const rows = await query(
    'SELECT id, name, slug, type, base_url, contact_email, is_active, created_at FROM sources WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

export async function updateContactEmail(id, { contactEmail, isActive }) {
  const existing = await findById(id);
  if (!existing) return null;

  const nextEmail = contactEmail === undefined ? existing.contact_email : (contactEmail || null);
  const nextActive = isActive === undefined ? existing.is_active : (isActive ? 1 : 0);

  await query(
    'UPDATE sources SET contact_email = ?, is_active = ? WHERE id = ?',
    [nextEmail, nextActive, id]
  );
  return findById(id);
}

export async function setActive(id, isActive) {
  const result = await query('UPDATE sources SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
  if (result.affectedRows === 0) return null;
  return findById(id);
}
