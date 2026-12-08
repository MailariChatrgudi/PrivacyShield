// services/admin.service.js
// Admin operations: manage source contact emails / active status, list all requests,
// and update removal request statuses.

import * as sourceRepo from '../repositories/source.repo.js';
import * as removalRepo from '../repositories/removal.repo.js';
import { AppError } from '../middleware/error.js';

function toAdminSource(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    baseUrl: row.base_url,
    contactEmail: row.contact_email,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

/** List all sources (listing + lazily created breach sources). */
export async function listSources() {
  const rows = await sourceRepo.listAll();
  return rows.map(toAdminSource);
}

/** Update a source's contact_email (and optionally isActive). */
export async function updateSource(id, { contactEmail, isActive }) {
  const updated = await sourceRepo.updateContactEmail(id, { contactEmail, isActive });
  if (!updated) {
    throw new AppError('NOT_FOUND', 'Source not found.', 404);
  }
  return toAdminSource(updated);
}

/** Activate or deactivate a source. Deactivated listing sources are skipped in scans. */
export async function setSourceActive(id, isActive) {
  const updated = await sourceRepo.setActive(id, isActive);
  if (!updated) {
    throw new AppError('NOT_FOUND', 'Source not found.', 404);
  }
  return toAdminSource(updated);
}

/** List all removal requests across all users (masked identifiers only). */
export async function listAllRequests(status) {
  const rows = await removalRepo.listAllAdmin(status);
  return rows.map((r) => ({
    id: r.id,
    userName: r.user_name,
    source: r.source_name,
    sourceContactEmail: r.source_contact_email,
    title: r.finding_title,
    maskedSnippet: r.masked_snippet,
    status: r.status,
    emailSubject: r.email_subject,
    emailSentAt: r.email_sent_at,
    emailPreviewUrl: r.email_preview_url,
    adminNote: r.admin_note,
    createdAt: r.created_at,
    resolvedAt: r.resolved_at,
  }));
}

/** Update a removal request's status; requires a note when marking not_removable. */
export async function updateRequestStatus(id, { status, note }) {
  const existing = await removalRepo.findById(id);
  if (!existing) {
    throw new AppError('NOT_FOUND', 'Removal request not found.', 404);
  }

  const trimmedNote = typeof note === 'string' ? note.trim() : '';
  if (status === 'not_removable' && !trimmedNote) {
    throw new AppError(
      'VALIDATION_ERROR',
      'A note explaining why is required when marking a request not_removable.',
      400
    );
  }

  const updated = await removalRepo.updateStatusAdmin(id, {
    status,
    adminNote: trimmedNote || null,
  });

  return {
    id: updated.id,
    status: updated.status,
    adminNote: updated.admin_note,
    resolvedAt: updated.resolved_at,
  };
}
