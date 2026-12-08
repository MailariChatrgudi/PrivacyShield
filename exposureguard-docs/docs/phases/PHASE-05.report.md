# Phase 5 Report – Phone scan

## 1. What was built
Phase 5 completes phone scanning across all active mock listing websites (`9` active sites currently in `sources`, including the student's 9th site `1-win`). `listingScan.service.js` decrypts the verified phone number briefly in memory, queries every active listing site's `/site/:slug/directory?phone=` endpoint in parallel (`Promise.allSettled`, 5-second timeout per site), parses `.listing-card` HTML elements with Cheerio, and produces masked findings (`+91 XXXXX XX001`) marked `removable` only if the source has a `contact_email`. `scan.service.js` blocks duplicate parallel scans for the same identifier (`409 CONFLICT`), routes `phone` vs `email` scans cleanly, and records final statuses `completed`, `partial` (when some sites fail), or `failed` (when all fail). On the client, `Identifiers.jsx` enables **Scan phone** for OTP-verified numbers, and `Scan.jsx` polls `GET /scans/:id` every 1 s while `running`, shows partial/failed banners, and groups findings by source.

## 2. Files created/changed
- `server/src/repositories/source.repo.js` – Added `listActiveListingSources()` to fetch active `type='listing'` sources.
- `server/src/repositories/scan.repo.js` – Added `findRunningForIdentifier()` to prevent duplicate parallel scans.
- `server/src/services/listingScan.service.js` – Parallel Axios + Cheerio HTML scanner returning masked hits, failed sources, and `completed` / `partial` / `failed` status.
- `server/src/services/scan.service.js` – Added running-scan conflict guard (`409 CONFLICT`) and the phone listing scan branch.
- `client/src/pages/app/Identifiers.jsx` – Enabled **Scan phone** button for verified phone numbers.
- `client/src/pages/app/Scan.jsx` – Added 1 s polling while `running`, live progress chips, partial/failed banners, and findings grouped by source.
- `server/scripts/verify/phase5.mjs` – Automated Phase 5 verification (Demo A/B/C, cross-user 404, re-scan history, `MOCK_FAIL_SLUG` partial scan, duplicate 409, all-fail `failed`) + Phase 4/3/2/1/0 regression.

## 3. Key concepts
- **Parallel requests (`Promise.allSettled`)**: Checking 9 websites one by one would wait on every slow site; `Promise.allSettled` sends all HTTP requests at the same time and collects both successes and failures cleanly.
- **Cheerio HTML parsing**: `cheerio.load(html)` parses the returned HTML string so `$('.listing-card')` counts and extracts matches without launching a browser.
- **Partial failure handling**: If one mock directory crashes (`500`) or times out (`5s`), findings from the other 8 sites are still saved and the scan status becomes `partial` with the failed source named.
- **Duplicate scan lock (`409 CONFLICT`)**: Checking for an existing `status = 'running'` scan row before creating a new scan prevents double-clicking from starting two identical scans at once.
- **Data isolation (`WHERE id = ? AND user_id = ?`)**: Every `GET /scans/:id` query checks both the scan ID and the logged-in user's ID from the JWT, returning `404` if another user tries to read it.

## 4. How data flows
1. User clicks **Scan phone** (`POST /api/v1/scans { identifierId }`) -> `auth` -> `requireConsent` -> `scanLimiter`.
2. `scan.service.js` verifies ownership + `is_verified === 1`, checks `findRunningForIdentifier()` (`409` if running), and inserts a `scans` row (`status = 'running'`).
3. `listingScan.service.js` decrypts the phone in memory, converts `+919000000001` -> `9000000001`, calls all active listing sites in parallel via `Promise.allSettled`, and parses `.listing-card` hits with Cheerio.
4. `scan.service.js` saves masked `findings` (`removable = Boolean(source.contact_email)`) and updates the scan row to `completed`, `partial`, or `failed`.
5. Client navigates to `/app/scans/:id` (polling every 1 s if still `running`) and displays findings grouped by source.

## 5. Verification evidence
Client build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 1677 modules transformed.
✓ built in 7.81s
```

`npm run verify:phase5` (all 9 active listing sites scanned locally in **141 ms**):
```
━━━ ExposureGuard – Phase 5 Verification ━━━

  ✅ PASS  Demo A scan completed in 141ms: 6 masked findings (5 removable, 1 not)
  ✅ PASS  Demo B (1 finding) and Demo C (0 findings, completed) verified
  ✅ PASS  Cross-user access blocked (404) and re-scan creates new row while keeping old scan
  ✅ PASS  Partial scan (5/6 findings saved, CityDirectory reported) & parallel 409 CONFLICT verified
  ✅ PASS  All-sources-failing scan properly marked status="failed" with errorMessage

━━━ Running Phase 4 (+ 3, 2, 1, 0) Regression Checks ━━━
  ... (7/7 P4, 8/8 P3, 10/10 P2, 9/9 P1, 6/6 P0 passed; live XON skipped)
  ✅ PASS  Phase 4 + 3 + 2 + 1 + 0 regression suite passed

━━━ Phase 5 Results: 6 passed, 0 failed ━━━
```

## 6. Student task
Add a `GET /api/v1/scans/:id/summary` endpoint returning `{ scanId, status, totalFindings, perSource: [{ source, count, removable }] }` for the authenticated user's scan, along with a verification check in `server/scripts/verify/phase5.mjs`.

## 7. Viva questions
1. **Walk through how HTML parsing works step by step during a phone scan.**
   *Model answer:* `listingScan.service.js` decrypts the phone in memory, strips `+91` to get 10 digits, sends parallel GET requests to `/site/:slug/directory?phone=...`, loads each HTML body into `cheerio.load(html)`, selects `.listing-card` nodes, and saves `maskedSnippet` (`+91 XXXXX XX001`) without storing the raw HTML or phone.
2. **What happens if one mock listing site is down or times out?**
   *Model answer:* Because we use `Promise.allSettled` with a 5-second Axios timeout, that single site is recorded in `failedSources`, findings from all healthy sites are still saved, and the scan is marked `partial` with the failed site name shown in a warning banner.
3. **Why do we scan all sites in parallel instead of a sequential `for` loop?**
   *Model answer:* A sequential loop adds up every site's latency (e.g., 9 × 2s = 18s if slow), whereas parallel requests finish in the time of the slowest single site (observed **141 ms** locally).
4. **How do you prevent one user from viewing another user's scan results?**
   *Model answer:* `req.user.id` comes from the verified JWT (never from request body/params), and `scan.repo.findByIdForUser(scanId, userId)` filters with `WHERE s.id = ? AND s.user_id = ?`, returning `404 NOT_FOUND` if the scan belongs to someone else.
5. **What happens if a user double-clicks "Scan phone" quickly?**
   *Model answer:* `scan.service.js` checks `scanRepo.findRunningForIdentifier(identifierId)` before inserting a new scan and returns `409 CONFLICT` if a `running` scan already exists.

## 8. For the report team
- **Figures to draw:** Phone Scan Sequence Diagram (`Identifiers UI -> POST /scans -> scan.service -> listingScan.service -> Promise.allSettled -> 9 Mock Sites -> Cheerio -> MySQL findings`).
- **Screenshots to take:**
  - `docs/screenshots/phase5-scan-demo-a.png` – `/app/scans/:id` for Demo A (`9000000001`) showing 6 findings (5 removable, 1 locked) grouped by source.
  - `docs/screenshots/phase5-scan-empty.png` – `/app/scans/:id` for Demo C (`9000000003`) showing "No exposures found".
  - `docs/screenshots/phase5-verify.png` – PowerShell showing `npm run verify:phase5` passing 6/6 (`141ms`).
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-05-01 | `POST /scans` for Demo A (`9000000001`) | `completed`, 6 findings (5 removable, 1 not), masked only | Pass (`141ms`, 6 findings) |
| TC-05-02 | `POST /scans` for Demo B (`9000000002`) & Demo C (`9000000003`) | 1 finding; 0 findings (`completed`) | Pass (1; 0) |
| TC-05-03 | User B calls `GET /scans/:userAScanId` | HTTP 404 `NOT_FOUND` | Pass (404) |
| TC-05-04 | Concurrent `POST /scans` on slow source | 2nd request returns `409 CONFLICT` | Pass (409) |
| TC-05-05 | `MOCK_FAIL_SLUG=city-directory` | Scan status `partial`, 5 remaining findings saved | Pass (`partial`, 5 findings) |
| TC-05-06 | All sources unreachable | Scan status `failed` with `errorMessage` | Pass (`failed`) |
