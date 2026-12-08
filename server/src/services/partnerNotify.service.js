// services/partnerNotify.service.js
// Sends a signed HMAC-SHA256 removal notification to a participating partner
// platform (e.g. LoanLeadsHub in mock-sources). Never logs raw PII and never
// throws back to the user if the partner endpoint is unreachable.

import crypto from 'crypto';
import { env } from '../config/env.js';

/** Sign JSON payload with shared PARTNER_WEBHOOK_SECRET. */
export function signPartnerPayload(payloadString) {
  return crypto
    .createHmac('sha256', env.partnerWebhookSecret)
    .update(payloadString)
    .digest('hex');
}

/** Notify partner inbox API; returns { delivered, status } without throwing. */
export async function notifyPartner({ requestId, rawPhone }) {
  const digits = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  const body = {
    ref: `ER-${requestId}`,
    phone: digits,
    callbackUrl: `http://localhost:${env.port}/api/v1/webhooks/partner-decision`,
    requestedAt: new Date().toISOString(),
  };

  const payload = JSON.stringify(body);
  const signature = signPartnerPayload(payload);

  try {
    const res = await fetch(`${env.mockSourcesUrl}/partner/api/inbox`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Signature': signature,
      },
      body: payload,
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      console.warn(`[partner] Notify failed for ER-${requestId}: HTTP ${res.status}`);
      return { delivered: false, status: res.status };
    }

    return { delivered: true, status: res.status };
  } catch (err) {
    // Request remains pending; admin manual fallback remains available
    console.warn(`[partner] Notify unreachable for ER-${requestId}: ${err.message}`);
    return { delivered: false, status: null };
  }
}
