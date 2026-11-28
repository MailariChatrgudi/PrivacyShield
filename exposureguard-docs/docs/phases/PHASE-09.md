# Phase 9 – Hardening, testing, demo

**Goal**: Trustworthy, demo-ready project plus material for the report and viva.

## Build / do
1. Security review checklist (below) with fixes.
2. Add `server/scripts/verify/all.mjs` running every phase check and printing one summary table.
3. Test case table `docs/testing/TEST_CASES.md`: ID | module | steps | expected | actual | status. Only real results; generated from the verify scripts + manual runs.
4. Demo seed `npm run seed:demo`: demo user, identifiers, a finished scan, a few requests in different statuses.
5. `docs/DEMO_SCRIPT.md`: 6-minute walkthrough with exact clicks and talking points (see `08-MOCK_SOURCES.md`).
6. `docs/VIVA_QA.md`: 40 questions with short answers drawn from the real code.
7. Final README: setup, env, scripts, architecture summary, known limitations.
8. Screenshots of every main screen in `docs/screenshots/`.
9. Fresh-clone test: new folder, follow README only, app runs.

## Security checklist
- [ ] No secrets in repo (search for keys); `.env` ignored
- [ ] All SQL parameterised (search for template-literal SQL)
- [ ] helmet, CORS origin restricted, rate limits active on auth/OTP/scan
- [ ] No raw identifiers/passwords in logs or responses (grep logs after a full run)
- [ ] Authorisation tests: user vs user, user vs admin
- [ ] Error responses do not leak stack traces in production mode
- [ ] `npm audit` reviewed (report real findings)

## Verification script checks
- `npm run verify:all` all PASS (SKIPPED allowed only for the optional live-API check).
- Cross-user access attempts return 403/404 on every user-owned route (loop over routes).
- Fresh DB -> migrate -> seed -> demo seed -> dashboard shows expected counts.

## Acceptance checklist
- [ ] Demo runs end-to-end twice in a row without manual fixes
- [ ] Test case table complete and honest
- [ ] README works from a clean clone
- [ ] Phase reports 0-9 exist
- [ ] Student can explain each module without notes (mock viva done)

## Viva prep
Draw and explain the architecture. Walk through a scan from click to database. What are the limitations? What would you build next? How did you protect user data?
