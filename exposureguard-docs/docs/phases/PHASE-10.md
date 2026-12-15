# Phase 10 – Fixes and UI refresh (do in this order; stop at each gate)
Backend = demo-grade, frontend = polished. Do not refactor unrelated code. After each task: run `npm run verify:phase10` (add checks as listed), run all earlier verifies, take screenshots, write the report section, then STOP for `approved 10A / 10B / 10C`.

## Task 10A – Do not allow selecting "not removable" findings (small, do first)
**Problem**: a finding whose source has no removal contact (breach sources, or listing sources without contact email) is shown as "Not removable", but the user can still tick it and send it with the others.
**Rule**: `removable = source.contact_email IS NOT NULL OR source is a partner-console source`.
**Frontend (Scan results)**
- Non-removable rows: checkbox disabled (`disabled`, `aria-disabled`), lock icon, neutral "Not removable" pill and one line of reason: "No removal contact available for this source."
- "Select all" and any group select only toggle removable rows. If none are removable, hide the sticky action bar and show a note.
- Sticky bar text = "Authorise removal (n)" where n counts only selected removable rows. Top summary chips: "X exposures - Y can be requested - Z can't".
**Backend** (defence in depth; never trust the UI)
- `POST /removal-requests`: process only removable findings; return `{ created:[...], skipped:[{findingId, reason:"NO_CONTACT"}] }`. If nothing is removable return 400 `NOTHING_TO_REQUEST`.
- Do **not** create `not_removable` request rows at authorise time any more. `not_removable` now comes only from a partner rejection or an admin update. Update Dashboard wording/tests accordingly.
**Verify (phase10.mjs, part A)**
- Demo A (6 findings: 5 removable, 1 not): send all 6 ids -> 5 created, 1 skipped `NO_CONTACT`, no row for the skipped one.
- Only non-removable ids -> 400 `NOTHING_TO_REQUEST`.
- Email scan finding (breach source with no contact) -> skipped. Give that breach source a contact in admin -> next scan marks new findings removable.
- Update the earlier Phase 6 checks that expected "5 pending + 1 not_removable" (it is now 5 pending + 1 skipped).
- UI manual: disabled checkbox cannot be ticked by mouse or keyboard; select-all skips it.

## Task 10B – Second partner console: CityDirectory (generalise, do not copy-paste)
Now two third-party platforms use the notification flow instead of email: **LoanLeadsHub** and **CityDirectory**. The other sources keep the email path.
- Make the partner console **config-driven by slug**: `mock-sources/src/partners.json` with `{ slug, name, brandColor, tagline, rejectReasons[] }` for `loan-leads` and `city-directory`.
- Routes: `/partner/:slug` (console UI), `/partner/:slug/api/inbox` (POST signed notification, GET list), `/partner/:slug/api/inbox/:ref/decision`, `/partner/:slug/api/reset`. Each partner has its **own inbox and its own copy of listing data**. Approving at one platform deletes the listing only there.
- Server: `PARTNER_NOTIFY_SOURCES=loan-leads,city-directory`; the notify payload includes `sourceSlug`; the same signed webhook `POST /api/v1/webhooks/partner-decision` handles both (ref is unique).
- Visual identity: CityDirectory console has a different name, colour (civic teal/blue) and copy from LoanLeadsHub, so a viewer sees two separate companies. Both consoles are light themed and mobile responsive (see 07C), bell with unread count, notification cards, Approve (success) / Reject (danger outline, reason dropdown), reset button.
**Verify (phase10.mjs, part B)**
- Authorise both a LoanLeadsHub and a CityDirectory finding: **no email** for either; each notification appears **only** in its own inbox.
- Approve at CityDirectory: request `removed`; city-directory search for that phone is empty; loan-leads results unchanged. Reject at LoanLeadsHub with a reason: `not_removable`, `admin_note` = reason.
- Bad signature -> 401 on both consoles; repeated webhook is a no-op; reset restores each platform separately.
- A request for a source that is not a partner (e.g. JobBoardIndia) still sends the email.
- Demo script check (manual): Demo A phone -> authorise all removable -> open both consoles side by side -> approve one, reject the other -> dashboard shows 1 removed, 1 not removable, others pending by email.

## Task 10C – Light theme, colour system and mobile responsiveness
Follow `docs/07C-DESIGN_LIGHT_THEME.md` exactly (tokens, colour-to-action map, layouts, screens). Apply to Dashboard, Identifiers, Scan results, Requests, Admin Sources, Admin Requests, Login/Register/Consent, and both partner consoles. Do not change business logic.
Order: tokens + shared components (Button, Card, StatusPill, StatCard, Input, Modal/BottomSheet, Toast, Skeleton, EmptyState) -> app shell (sidebar / top bar + bottom tabs) -> Dashboard -> Scan results (with 10A rules) -> other pages -> partner consoles -> polish.
**Verify**
- Playwright (or Chrome DevTools) screenshots of every page at 360, 390, 768 and 1440 px saved to `docs/screenshots/phase10-*.png`; report any page with horizontal scroll (must be none).
- A script that checks contrast for every token pair used for text/background and prints the ratios (all text pairs >= 4.5:1).
- Keyboard walk-through of Identifiers and Scan results; focus ring visible.
- Console free of errors; `npm run build` passes.
- Previous verify scripts still pass.

## Student task
Add a "Not removable - why?" tooltip/popover on the lock pill that explains the reasons (no contact email; platform rejected; admin marked), with your own wording.

## Viva prep
Why is the rule enforced on the server as well as the UI? What does the HMAC signature on the webhook prove? How does one console code path serve two platforms? Why do we use one colour per meaning?
