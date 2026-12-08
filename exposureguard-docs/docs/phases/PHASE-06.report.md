# Phase 6 Report – Removal requests, email, admin

## 1. What was built
Phase 6 implements removal authorisation, erasure-request email delivery (Ethereal in development with automatic `jsonTransport` offline fallback), user request status tracking, and admin management for sources and removal requests. When a user selects findings and clicks **Authorise removal**, `removal.service.js` inserts all `removal_requests` rows inside a database transaction (`pending` for sources with `contact_email`, `not_removable` for sources without), commits, and then sends erasure emails (`Ref ER-{id}`) with the identifier decrypted just-in-time in memory inside the email body only. If an email fails, the row stays `pending` with `email_sent_at = NULL`. Admins can list sources, edit source contact emails, activate/deactivate sources (deactivated sources are skipped by subsequent scans), list all requests, and update request statuses (`removed`, `not_removable` requiring a note, or `pending`). On the client, `Scan.jsx` adds selection checkboxes + confirmation modal, `Requests.jsx` shows status pills and Ethereal preview links, and `admin/Sources.jsx` and `admin/Requests.jsx` provide admin controls. *(Scope note: `resend` endpoint and `audit_logs` were skipped per lean demo-grade backend scope.)*

## 2. Files created/changed
- `server/src/config/mailer.js` – Lazy Nodemailer transporter (SMTP -> Ethereal dev inbox -> offline `jsonTransport` fallback); never logs email bodies or raw identifiers.
- `server/src/emails/erasureRequest.template.js` – Builds subject (`Ref ER-{id}`), plain-text, and HTML erasure-request emails.
- `server/src/repositories/removal.repo.js` – Parameterised SQL queries for `removal_requests` (mark sent, user list, admin list, admin status update).
- `server/src/repositories/finding.repo.js` & `source.repo.js` – Added `findForRemoval()`, `listAll()`, `findById()`, `updateContactEmail()`, and `setActive()`.
- `server/src/services/removal.service.js` & `admin.service.js` – Transactional request creation + post-commit email sending, duplicate/ownership guards, and admin source/status management.
- `server/src/controllers/removal.controller.js`, `admin.controller.js` & `routes/removal.routes.js`, `admin.routes.js`, `index.js` – Validation and routing for `/removal-requests` and `/admin/*`.
- `client/src/pages/app/Scan.jsx` & `Requests.jsx` – Finding selection checkboxes, sticky authorise bar, confirm modal, status filters, and Ethereal preview links.
- `client/src/pages/admin/Sources.jsx` & `Requests.jsx` – Admin edit-contact-email, activate/deactivate toggle, and request status update UI.
- `client/src/components/layout/AppLayout.jsx` – Removed skipped `Scan History` link from sidebar.
- `server/scripts/verify/phase6.mjs` – Automated Phase 6 verification (5+1 authorise, Ethereal preview, 409/404/403/400 guards, admin status + deactivate skip, `MAIL_MODE=fail`) + Phase 5..0 regression.

## 3. Key concepts
- **Transaction before external I/O**: Creating `removal_requests` inside `withTransaction` and committing *before* calling SMTP ensures a slow or failing mail server never holds open database locks or rolls back already-sent emails.
- **Just-in-time decryption**: Raw phone/email values are decrypted only inside `removal.service.js` right before formatting the email body, never logged to console and never returned in the API JSON.
- **Ethereal + `jsonTransport` fallback**: Ethereal gives a real temporary inbox URL (`https://ethereal.email/message/...`) for live viva demos without sending real spam; if the PC is offline, `jsonTransport` lets the app continue working cleanly.
- **Role-based admin controls (`requireRole('admin')`)**: Only admin accounts can modify `sources` or change a request's status to `removed` / `not_removable`.

## 4. How data flows
1. User ticks findings on `/app/scans/:id` and confirms **Authorise removal** -> `POST /api/v1/removal-requests { findingIds }`.
2. `removal.service` verifies ownership (`404` if foreign) and no existing request (`409 CONFLICT`), inserts rows in `withTransaction` (`pending` or `not_removable`), and commits.
3. For each `pending` row, it decrypts the identifier in memory, sends the `Ref ER-{id}` email via `mailer.js`, and saves `email_sent_at`, `email_message_id`, and `email_preview_url`.
4. User views `/app/requests` to track statuses and open Ethereal email previews; Admin logs in at `/admin/requests` to mark requests `removed` or `not_removable` (with note).

## 5. Verification evidence
Client build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 1677 modules transformed.
✓ built in 7.70s
```

`npm run verify:phase6`:
```
━━━ ExposureGuard – Phase 6 Verification ━━━

  ✅ PASS  Erasure email template builds subject, text, and HTML cleanly
  ✅ PASS  6 requests created (5 pending + 1 not_removable, previewUrl=Ethereal)
  ✅ PASS  Duplicate request (409) and cross-user finding (404) blocked
  ✅ PASS  Admin status update, 403 role guard, and deactivated-source scan skip verified
  ✅ PASS  Simulated mailer failure leaves request pending with emailSentAt=null

━━━ Running Phase 5 (+ 4, 3, 2, 1, 0) Regression Checks ━━━
  ... (6/6 P5, 7/7 P4, 8/8 P3, 10/10 P2, 9/9 P1, 6/6 P0 passed)
  ✅ PASS  Phase 5 + 4 + 3 + 2 + 1 + 0 regression suite passed

━━━ Phase 6 Results: 6 passed, 0 failed ━━━
```

## 6. Student task
Review [erasureRequest.template.js](file:///e:/Projects/PrivacySheild/server/src/emails/erasureRequest.template.js) and customise the wording/formatting of the plain-text and HTML email body (and confirm both versions render cleanly in the Ethereal preview link).

## 7. Viva questions
1. **Why can't ExposureGuard delete user data from other companies automatically?**
   *Model answer:* We have no database or API write access to external websites. Under privacy principles, only the organisation holding the data can erase it; our app discovers exposures, sends verifiable erasure requests (`Ref ER-{id}`), and tracks their status.
2. **Why do we commit the `removal_requests` transaction BEFORE sending emails?**
   *Model answer:* Sending emails over SMTP is slow external network I/O. Holding a MySQL transaction open while waiting on SMTP risks timeouts and lock contention; committing first assigns each request its `ER-{id}` safely, and if an email fails, the row stays `pending` with `email_sent_at = NULL`.
3. **Why use Ethereal Email in development instead of a real Gmail SMTP account?**
   *Model answer:* Ethereal creates disposable test inboxes on the fly without risking personal credentials or sending accidental emails to real addresses, while giving a shareable preview URL for live demos (and falling back to `jsonTransport` if offline).
4. **Trace the full lifecycle of a removal request.**
   *Model answer:* A finding with a source `contact_email` creates a `pending` request (without one, it starts as `not_removable`). After the erasure email is sent and the organisation replies, an admin updates the status to `removed` (setting `resolved_at`) or `not_removable` (requiring an explanatory note).
5. **What happens if an admin deactivates a source in `/admin/sources`?**
   *Model answer:* `is_active` is set to `0`; `listActiveListingSources()` filters `WHERE is_active = 1`, so future scans skip that source while historical findings and removal requests remain intact.

## 8. For the report team
- **Figures to draw:** Authorise Removal & Email Sequence Diagram (`Scan UI -> POST /removal-requests -> MySQL Transaction COMMIT -> Decrypt in Memory -> Nodemailer/Ethereal -> Admin PATCH Status`).
- **Screenshots to take:**
  - `docs/screenshots/phase6-select-findings.png` – Scan results with checkboxes and sticky "Authorise removal" bar + confirm modal.
  - `docs/screenshots/phase6-ethereal-preview.png` – User Requests page + opened Ethereal email preview showing `Ref ER-xx`.
  - `docs/screenshots/phase6-admin-requests.png` – Admin Requests page marking a request `Removed`.
  - `docs/screenshots/phase6-verify.png` – PowerShell showing `npm run verify:phase6` passing 6/6.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-06-01 | `POST /removal-requests` with 5 removable + 1 non-removable finding | 5 `pending` (with `emailSentAt` + Ethereal preview), 1 `not_removable` (no email) | Pass (5 + 1) |
| TC-06-02 | Re-submit same `findingId` / another user's `findingId` | `409 CONFLICT` / `404 NOT_FOUND` | Pass (409 / 404) |
| TC-06-03 | User calls `/admin/removal-requests` | `403 FORBIDDEN` | Pass (403) |
| TC-06-04 | Admin `PATCH /status` -> `not_removable` (no note) then `removed` | `400` without note; `200` with `resolvedAt` | Pass (400; 200) |
| TC-06-05 | Deactivate `city-directory`, scan Demo A | 5 findings instead of 6 | Pass (5 findings) |
| TC-06-06 | `MAIL_MODE=fail` on `POST /removal-requests` | Request created `pending`, `emailSentAt: null` | Pass |
