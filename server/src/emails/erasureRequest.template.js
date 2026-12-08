// emails/erasureRequest.template.js
// Builds the data-erasure request email sent to a source's contact address.
// The raw identifier is injected here and ONLY here (never logged or returned to API callers).

/**
 * Build subject, plain-text, and HTML body for an erasure request email.
 * @param {{ requestId: number, sourceName: string, identifierType: string, rawIdentifier: string, userName: string }} data
 */
export function buildErasureEmail({ requestId, sourceName, identifierType, rawIdentifier, userName }) {
  const ref = `ER-${requestId}`;
  const subject = `Request for erasure of personal data - Ref ${ref}`;
  const label = identifierType === 'phone' ? 'phone number' : 'email address';

  const text = [
    `To the Privacy / Grievance Team at ${sourceName},`,
    '',
    `I am writing on behalf of ${userName} (authorised via ExposureGuard) to request the erasure of the following personal ${label} listed on ${sourceName}:`,
    '',
    `  Identifier: ${rawIdentifier}`,
    `  Reference ID: ${ref}`,
    '',
    'In accordance with general data protection principles (user consent and right to erasure), please remove this record from your public listing/database and reply to confirm once completed.',
    '',
    `Please quote Reference ID ${ref} in your reply.`,
    '',
    'Thank you,',
    `${userName} (via ExposureGuard Request Tracker)`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 600px;">
      <p>To the Privacy / Grievance Team at <strong>${escapeHtml(sourceName)}</strong>,</p>
      <p>
        I am writing on behalf of <strong>${escapeHtml(userName)}</strong> (authorised via ExposureGuard)
        to request the erasure of the following personal ${escapeHtml(label)} listed on
        <strong>${escapeHtml(sourceName)}</strong>:
      </p>
      <div style="background: #f1f5f9; padding: 12px 16px; border-radius: 8px; margin: 16px 0; font-family: monospace;">
        <div><strong>Identifier:</strong> ${escapeHtml(rawIdentifier)}</div>
        <div><strong>Reference ID:</strong> ${escapeHtml(ref)}</div>
      </div>
      <p>
        In accordance with general data protection principles (user consent and right to erasure),
        please remove this record from your public listing/database and reply to confirm once completed.
      </p>
      <p>Please quote Reference ID <strong>${escapeHtml(ref)}</strong> in your reply.</p>
      <p>Thank you,<br />${escapeHtml(userName)} (via ExposureGuard Request Tracker)</p>
    </div>
  `;

  return { subject, text, html };
}

function escapeHtml(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
