// controllers/webhook.controller.js
// Handles signed partner decision webhooks without JWT authentication.
// Uses HMAC-SHA256 + crypto.timingSafeEqual and atomic idempotent status transitions.

import crypto from 'crypto';
import { signPartnerPayload } from '../services/partnerNotify.service.js';
import * as removalRepo from '../repositories/removal.repo.js';
import { success } from '../utils/response.js';
import { AppError } from '../middleware/error.js';

function verifyWebhookSignature(req) {
  const sig = String(req.get('X-Signature') || '').trim();
  if (!sig) return false;
  const raw = typeof req.rawBody === 'string' ? req.rawBody : JSON.stringify(req.body || {});
  const expected = signPartnerPayload(raw);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/** POST /api/v1/webhooks/partner-decision */
export async function partnerDecision(req, res) {
  if (!verifyWebhookSignature(req)) {
    throw new AppError('UNAUTHORIZED', 'Invalid webhook signature.', 401);
  }

  const { ref, decision, reason } = req.body || {};
  const match = /^ER-(\d+)$/.exec(String(ref || '').trim());
  if (!match) {
    throw new AppError('VALIDATION_ERROR', 'Valid ref (ER-<id>) is required.', 400);
  }
  if (!['approved', 'rejected'].includes(decision)) {
    throw new AppError('VALIDATION_ERROR', 'decision must be approved or rejected.', 400);
  }

  const requestId = Number(match[1]);
  const existing = await removalRepo.findById(requestId);
  if (!existing) {
    throw new AppError('NOT_FOUND', `Removal request ER-${requestId} not found.`, 404);
  }

  // Idempotent: repeat webhooks or already-resolved requests make no change
  if (existing.status !== 'pending') {
    return success(res, {
      id: existing.id,
      ref: `ER-${existing.id}`,
      status: existing.status,
      ignored: true,
    });
  }

  const nextStatus = decision === 'approved' ? 'removed' : 'not_removable';
  const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 255) : '';
  const nextNote =
    decision === 'rejected'
      ? cleanReason || 'Rejected by partner data protection officer.'
      : null;

  const updated = await removalRepo.resolveFromWebhook(requestId, {
    status: nextStatus,
    adminNote: nextNote,
  });

  if (!updated) {
    // Lost a race to another concurrent transition -> treat safely as idempotent
    const current = await removalRepo.findById(requestId);
    return success(res, {
      id: requestId,
      ref: `ER-${requestId}`,
      status: current?.status || existing.status,
      ignored: true,
    });
  }

  return success(res, {
    id: updated.id,
    ref: `ER-${updated.id}`,
    status: updated.status,
    adminNote: updated.admin_note,
    resolvedAt: updated.resolved_at,
    ignored: false,
  });
}
