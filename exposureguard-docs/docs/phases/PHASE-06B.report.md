# Phase 6B Report – Partner Console (LoanLeadsHub Simulation)

## 1. What was built
Phase 6B adds a closed-loop third-party Partner Privacy Console simulation for **LoanLeadsHub** (`loan-leads`) at `http://localhost:5001/partner`. When a user authorises removal on a `LoanLeadsHub` finding, ExposureGuard skips email generation/sending (`email_sent_at` and `email_subject` stay `NULL` by design) and instead sends an HMAC-SHA256 signed notification to `mock-sources/partner/api/inbox`. On `/partner`, a simulated Data Protection Officer sees a live-polling unread inbox (2s interval), masked phone numbers, and **Approve removal** / **Reject** controls. Approving removes that phone number from LoanLeadsHub's live runtime listing data so re-scans no longer find it, then sends a signed webhook back to `POST /api/v1/webhooks/partner-decision`, flipping the user's request cleanly to `removed` (or `not_removable` with the rejection reason). On the client `Requests` page, `LoanLeadsHub` pending items display an `"Awaiting partner response"` pill and auto-refresh every 5s.

## 2. Files created/changed
- `mock-sources/src/partner.js` – Partner runtime listing store (`os.tmpdir()/exposureguard-partner-state.json`), HMAC-verified `/partner/api/inbox`, `/partner/api/inbox/:ref/decision`, `/partner/api/reset`, and polished dark `/partner` console HTML/JS UI.
- `mock-sources/src/server.js` – Parses `rawBody` for HMAC checking, reads listings from `getRuntimePeople()`, and mounts `/partner`.
- `server/.env.example`, `server/.env`, `server/src/config/env.js` – Added `PARTNER_WEBHOOK_SECRET` and `PARTNER_NOTIFY_SOURCES=loan-leads`.
- `server/src/app.js` – Preserves `req.rawBody` on JSON requests for `crypto.timingSafeEqual` webhook verification.
- `server/src/services/partnerNotify.service.js` – Signs and sends `POST /partner/api/inbox` (`X-Signature`) without logging PII or throwing on outage.
- `server/src/repositories/finding.repo.js` & `server/src/repositories/removal.repo.js` – Select `source_slug` and add atomic `resolveFromWebhook(id, { status, adminNote })`.
- `server/src/services/removal.service.js` – Routes `PARTNER_NOTIFY_SOURCES` (`loan-leads`) to `notifyPartner()` after commit (leaving `email_sent_at` NULL) and exposes `sourceSlug` / `isPartnerSource`.
- `server/src/controllers/webhook.controller.js`, `server/src/routes/webhook.routes.js`, `server/src/routes/index.js` – Mounts `POST /api/v1/webhooks/partner-decision` behind HMAC verification + idempotent pending-only update.
- `client/src/pages/app/Requests.jsx` – Displays `"Awaiting partner response"` badge and polls every 5s while any request is pending.
- `server/scripts/verify/phase6b.mjs`, `server/scripts/verify/phase6.mjs`, `server/package.json`, `package.json` – End-to-end Phase 6B automated suite + Phase 6 assertion alignment.

## 3. Key concepts
- **HMAC-SHA256 Signatures (`X-Signature`)**: Like sealing a letter with wax using a shared secret stamp (`PARTNER_WEBHOOK_SECRET`), both server and partner console compute `HMAC(rawBody)` and verify with constant-time `crypto.timingSafeEqual` so forged callbacks are rejected with `401`.
- **Idempotent Webhooks**: If network retries send the same `"approved"` webhook twice, checking `status === 'pending'` makes the second delivery a safe no-op rather than throwing an error or overwriting later state.
- **No Shared Removal API in Real Life (Limitation)**: Real data brokers rarely share a standard automated webhook protocol; this closed-loop simulation demonstrates how an interoperable privacy-removal standard could automate opt-outs.

## 4. How data flows
1. User clicks Authorise on a `LoanLeadsHub` finding -> `removal.service` inserts `pending` (`email_sent_at = NULL`), commits, and calls `partnerNotify.service` (`POST /partner/api/inbox` + `X-Signature`).
2. `mock-sources` stores the masked notification; `/partner` console picks it up within 2s and increments the unread bell.
3. Partner DPO clicks **Approve removal** -> `mock-sources` deletes `loan-leads` from that phone's runtime entry, saves JSON state, and sends signed `POST /api/v1/webhooks/partner-decision`.
4. Server verifies HMAC, flips the request from `pending` to `removed` with `resolved_at`, and the client `Requests.jsx` 5s poller reflects `Removed`.

## 5. Verification evidence
Client build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 2148 modules transformed.
✓ built in 7.42s
```

`npm run verify:phase6b`:
```
━━━ ExposureGuard – Phase 6B Verification ━━━
  ✅ PASS  Partner notification queued (no email, masked phone) while email source sent email
  ✅ PASS  Invalid HMAC signatures rejected (401) on both inbox and webhook
  ✅ PASS  Approve deleted loan-leads listing, triggered webhook -> removed, and isolated other sites
  ✅ PASS  Reset, reject reason -> not_removable, webhook idempotency, and 404 unknown ref verified
  ✅ PASS  Partner notify outage leaves request pending with no crash
  ✅ PASS  Phase 6..0 regression suite passed (6/6 P6, 6/6 P5, 7/7 P4 + 1 live skip, 8/8 P3, 10/10 P2, 9/9 P1, 6/6 P0)
━━━ Phase 6B Results: 6 passed, 0 failed ━━━
```

*(Honest note: runtime partner state is stored in `os.tmpdir()/exposureguard-partner-state.json` so writes do not restart `mock-sources`'s `node --watch` dev server during live demos.)*

## 6. Student task
Add a third decision option on `/partner`, **"Need more information"**, that records a note on the request (`admin_note`) via the webhook without marking it `removed` or `not_removable`, keeping it `pending` and showing that note on `Requests.jsx`.

## 7. Viva questions
1. **How does the webhook endpoint verify that a decision genuinely came from LoanLeadsHub without requiring a user JWT?**
   *Model answer:* Both ExposureGuard and LoanLeadsHub share `PARTNER_WEBHOOK_SECRET`; the sender hashes the raw JSON request body with `HMAC-SHA256` in `X-Signature`, and the server checks it using `crypto.timingSafeEqual`.
2. **Why should a webhook handler be idempotent?**
   *Model answer:* HTTP retries can deliver the same webhook twice; only transitioning rows whose status is still `'pending'` ensures duplicate deliveries return `200` with `ignored: true` instead of causing errors or duplicate updates.
3. **What happens if the LoanLeadsHub partner server is down when the user clicks Authorise Removal?**
   *Model answer:* `notifyPartner()` catches the error after the transaction commits, logs only the request reference (never the phone number), leaves the request `pending`, and an admin can still resolve it manually.
4. **Why is `LoanLeadsHub` an educational simulation rather than real third-party automation?**
   *Model answer:* Real websites rarely implement a shared deletion webhook standard; replacing email/manual portals with an industry-wide signed opt-out API is a clear future scope direction.
5. **Why does approving removal in `/partner` also edit runtime `mock-sources` data?**
   *Model answer:* Deleting `'loan-leads'` from that number's runtime sites list ensures that when the user runs a follow-up scan in ExposureGuard, the exposure genuinely disappears from `LoanLeadsHub` results while other sites stay intact.

## 8. For the report team
- **Figures to draw:** Closed-Loop Partner Webhook Sequence (`User Authorise -> POST /partner/api/inbox [HMAC] -> Partner Approve -> Delete Runtime Listing -> POST /webhooks/partner-decision [HMAC] -> Client 5s Poll`).
- **Screenshots to take:**
  - `docs/screenshots/phase6b-partner-empty.png` – Partner Console empty inbox with bell `0` and Reset button.
  - `docs/screenshots/phase6b-partner-inbox.png` – Notification card showing `ER-{id}`, masked phone, Approve/Reject controls.
  - `docs/screenshots/phase6b-partner-approved.png` – Approved card state after decision.
  - `docs/screenshots/phase6b-requests-polling.png` – User `Requests.jsx` showing `"Awaiting partner response"` pill flipping to `"Removed"`.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-6B-01 | Authorise LoanLeadsHub finding | `pending`, `emailSentAt: null`, partner inbox shows masked phone | Pass |
| TC-6B-02 | Unsigned/bad `X-Signature` to `/partner/api/inbox` or `/webhooks/partner-decision` | HTTP `401` | Pass |
| TC-6B-03 | Partner approves `ER-{id}` | Request `removed`, `loan-leads` search `.no-results`, others intact | Pass |
| TC-6B-04 | Partner rejects with reason | `not_removable` + `adminNote = reason` | Pass |
| TC-6B-05 | Repeat webhook or unknown `ER-99999999` | Repeat `ignored: true`; unknown `404` | Pass |
| TC-6B-06 | `POST /partner/api/reset` | Inbox cleared, `loan-leads` listing restored | Pass |
