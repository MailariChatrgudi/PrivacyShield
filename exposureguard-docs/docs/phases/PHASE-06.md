# Phase 6 – Removal requests, email, admin

**Goal**: Authorise removal -> emails sent -> statuses tracked -> admin can manage sources and update statuses.

## Build (server)
1. `config/mailer.js`: in development create an **Ethereal** test account at startup (`nodemailer.createTestAccount`) if SMTP vars are empty; expose `sendMail`; keep the preview URL (`nodemailer.getTestMessageUrl`).
2. `emails/erasureRequest.template.js`: subject `Request for erasure of personal data - Ref ER-{id}`; body: who is asking, the identifier (full value is required here and only here, decrypted just-in-time), the finding/source, a polite request to erase and confirm, reference ID, reply instruction. Mention applicable data-protection law in general terms (`[VERIFY wording against official DPDP Act 2023 text]`).
3. `removal.service`: for each selected finding (must belong to the user, not already requested): source has contact email -> create `pending` request in a transaction, send email, store `email_sent_at`, `message_id`, `preview_url`; no contact -> create `not_removable` (no email). Email failure -> keep request `pending` with `email_sent_at` NULL and a retry endpoint (`POST /removal-requests/:id/resend`) - add this endpoint.
4. Admin routes: sources CRUD (+ activate/deactivate), list all requests, `PATCH status` (sets `resolved_at` when moving to removed/not_removable, requires note for not_removable).
## Build (client)
Results page selection bar + confirm modal ("This will email N organisations"), Requests page with status pills + email preview link (dev), Admin Sources and Admin Requests pages.

## Verification script checks
- Authorise 5 removable + 1 non-removable: 5 `pending` with emails (preview URLs stored), 1 `not_removable` with no email.
- Same finding twice -> `CONFLICT`. Other user's finding -> 404/403.
- Email content contains reference ID and source name; the **response** to the client never contains the raw identifier.
- Admin PATCH changes status and `resolved_at`; user cannot call admin routes (403).
- Deactivated source is skipped by later scans.
- Mailer failure (simulated) leaves request pending and `resend` works.
- Transaction safety: if sending throws before commit, no orphan request row (or documented behaviour for the chosen design).

## Acceptance checklist
- [ ] Browser end-to-end: scan -> select -> authorise -> Ethereal preview opens -> admin marks Removed -> user sees updated status
- [ ] UI never promises deletion; wording says "request sent"
- [ ] `npm run verify:phase6` (+ regression) all PASS

## Student task
Write the plain-text version of the erasure email template (`erasureRequest.text.js`) and include both versions in the mail.

## Viva prep
Why can't the app delete data itself? What is a transaction and where did you use it? Why Ethereal? What is the lifecycle of a removal request? What do you do when the email fails?
