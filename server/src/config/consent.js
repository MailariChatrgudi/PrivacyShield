// config/consent.js
// Single source of truth for the privacy & scanning consent statement.
// Stored alongside each user's consent row so historical agreements keep the
// exact wording the user agreed to.

export const CONSENT_STATEMENT = `By accepting this consent, you authorise ExposureGuard (an academic mini project) to:
1. Store your monitored phone number and email address securely using HMAC-SHA256 hashing and AES-256-GCM encryption so we can match and scan on your behalf.
2. Check your email address against the public XposedOrNot breach API (and cache the result) and scan our controlled mock listing directories for your verified phone number.
3. Send automated data-erasure request emails on your behalf only to the sources you explicitly select and authorise.

Important limitations:
- ExposureGuard never deletes data held by external organisations; it only sends and tracks removal requests.
- Removal depends on each organisation's response, and scanning covers supported sources only.
- You may delete your account and all stored identifiers at any time.`;
