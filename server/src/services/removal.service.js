// services/removal.service.js
// Creates removal_requests inside a transaction, commits, then sends erasure
// emails after commit. A failed email leaves the request pending with email_sent_at NULL.

import { withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { sendMail } from '../config/mailer.js';
import { buildErasureEmail } from '../emails/erasureRequest.template.js';
import { notifyPartner } from './partnerNotify.service.js';
import * as findingRepo from '../repositories/finding.repo.js';
import * as removalRepo from '../repositories/removal.repo.js';
import * as userRepo from '../repositories/user.repo.js';
import { decrypt } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';

function isPartnerSource(slug) {
  return Boolean(slug && env.partnerNotifySources.includes(slug));
}

/** Authorise removal for one or more findings belonging to the logged-in user. */
export async function authoriseRemoval(userId, findingIds) {
  const uniqueIds = [...new Set(findingIds.map(Number))];
  const rows = await findingRepo.findForRemoval(uniqueIds);

  if (rows.length !== uniqueIds.length) {
    throw new AppError('NOT_FOUND', 'One or more findings were not found.', 404);
  }

  for (const row of rows) {
    if (row.scan_user_id !== userId) {
      throw new AppError('NOT_FOUND', 'One or more findings were not found.', 404);
    }
    if (row.existing_request_id) {
      throw new AppError(
        'CONFLICT',
        'A removal request already exists for one or more selected findings.',
        409
      );
    }
  }

  const user = await userRepo.findById(userId);
  const userName = user?.name || 'ExposureGuard User';

  // Step 1: Create all removal_requests rows in a single transaction and COMMIT
  const created = await withTransaction(async (conn) => {
    const items = [];
    for (const row of rows) {
      const hasContact = Boolean(row.contact_email);
      const status = hasContact ? 'pending' : 'not_removable';
      const adminNote = hasContact ? null : 'No removal contact email published for this source.';

      const [res] = await conn.execute(
        `INSERT INTO removal_requests (user_id, finding_id, source_id, status, admin_note, resolved_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, row.id, row.source_id, status, adminNote, hasContact ? null : new Date()]
      );

      const requestId = res.insertId;
      const partnerSource = isPartnerSource(row.source_slug);
      const subject =
        hasContact && !partnerSource ? `Request for erasure of personal data - Ref ER-${requestId}` : null;
      if (subject) {
        await conn.execute('UPDATE removal_requests SET email_subject = ? WHERE id = ?', [
          subject,
          requestId,
        ]);
      }

      items.push({ requestId, row, status, subject, partnerSource });
    }
    return items;
  });

  // Step 2: After COMMIT, notify partner APIs (no email) OR send erasure emails
  const results = [];
  for (const item of created) {
    const { requestId, row, status, partnerSource } = item;
    let emailSentAt = null;
    let emailPreviewUrl = null;
    let partnerNotified = false;

    if (status === 'pending' && partnerSource) {
      // Partner Console source: no email generated or sent; email_sent_at stays NULL
      const rawPhone = decrypt(row.value_encrypted);
      const notifyRes = await notifyPartner({ requestId, rawPhone });
      partnerNotified = notifyRes.delivered;
    } else if (status === 'pending' && row.contact_email) {
      try {
        // Decrypt identifier only in memory inside the email body — never logged
        const rawIdentifier = decrypt(row.value_encrypted);
        const mail = buildErasureEmail({
          requestId,
          sourceName: row.source_name,
          identifierType: row.identifier_type,
          rawIdentifier,
          userName,
        });

        const sent = await sendMail({
          to: row.contact_email,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        });

        await removalRepo.markEmailSent(requestId, {
          subject: mail.subject,
          messageId: sent.messageId,
          previewUrl: sent.previewUrl,
        });

        emailSentAt = new Date().toISOString();
        emailPreviewUrl = sent.previewUrl;
      } catch (err) {
        // Leave request pending with email_sent_at = NULL (never log raw identifier)
        console.warn(`[removal] Email send failed for request ER-${requestId}: ${err.message}`);
      }
    }

    results.push({
      id: requestId,
      findingId: row.id,
      source: row.source_name,
      sourceSlug: row.source_slug,
      isPartnerSource: partnerSource,
      partnerNotified,
      title: row.title,
      maskedSnippet: row.masked_snippet,
      status,
      emailSentAt,
      emailPreviewUrl,
    });
  }

  return results;
}

/** List all removal requests owned by the user (optional status filter). */
export async function listUserRequests(userId, status) {
  const rows = await removalRepo.listByUser(userId, status);
  return rows.map((r) => ({
    id: r.id,
    findingId: r.finding_id,
    source: r.source_name,
    sourceSlug: r.source_slug,
    isPartnerSource: isPartnerSource(r.source_slug),
    sourceType: r.source_type,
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
