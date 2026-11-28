# Phase 5 – Phone scan

**Goal**: Verified phone numbers are scanned across mock sites; masked findings are stored and shown.

## Build
1. `listingScan.service.js` per `08-MOCK_SOURCES.md` contract (parallel, 5 s timeout, Cheerio, partial/failed handling).
2. Extend `scan.service`: branch on identifier type; create scan row `running` -> findings -> `completed|partial|failed`; `finding.removable` from source contact.
3. Prevent duplicate parallel scans for the same identifier (return `CONFLICT` if one is running).
4. Client: Scan page with live progress (poll `GET /scans/:id` every 1 s until not running), animated per-source status chips, results grouped by source, masked values, removable badge, empty state, partial-scan warning banner.
5. `verify/phase5.mjs`.

## Verification script checks
- Demo A (`9000000001`): scan returns 6 findings, 5 removable + 1 not removable (matches the seeded planning).
- Demo B: 1 finding. Demo C: 0 findings and status `completed`.
- Findings never contain the raw phone; `maskedSnippet` format correct.
- With `MOCK_FAIL_SLUG` set: status `partial`, other findings still stored, failed source reported.
- With all sources failing: status `failed` with an error message.
- Another user cannot read my scan (`GET /scans/:id` -> 404/403).
- Re-scan creates a new scan row; old scan remains.
- Scan time for 8 sites under ~3 s locally (report the real number).

## Acceptance checklist
- [ ] Browser: verify phone -> scan -> animated progress -> results
- [ ] Partial and empty states look intentional
- [ ] `npm run verify:phase5` (+ regression) all PASS

## Student task
Add a `GET /scans/:id/summary` endpoint returning counts per source and a verify check.

## Viva prep
Explain how parsing works step by step. What happens if a source is down? Why is the scan not a single sequential loop? How do you prevent one user seeing another user's data?
