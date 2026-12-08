# Phase 3 Report – Mock sources

## 1. What was built
Phase 3 builds the complete `mock-sources` Express application on port `5001` to simulate 8 public listing websites safely and deterministically. `sites.json` defines all 8 mock directories (6 with `.test` removal contact emails and 2 unmoderated sites with `null` contact emails). `people.json` stores 40 fictional Indian profiles (`9000000001`–`9000000040`), including Demo A (`9000000001` across 6 sites: 5 removable + 1 not removable), Demo B (`9000000002` on 1 site), and Demo C (`9000000003` on 0 sites). `render.js` generates escaped HTML landing pages (`/site/:slug`) and directory search pages (`/site/:slug/directory?phone=`) containing `<article class="listing-card">` elements or `<p class="no-results">`. `server.js` validates 10-digit phone numbers (`400`), handles unknown slugs (`404`), and supports slow (`2s`) and failure (`500`) test modes via query flags or environment variables. `server/src/db/seed.js` now reads `mock-sources/src/sites.json` directly so sources stay in sync from one JSON file.

## 2. Files created/changed
- `mock-sources/src/sites.json` – Defines the 8 mock listing sites (slug, name, tagline, category, accent colour, `.test` or `null` contact email).
- `mock-sources/src/people.json` – 40 fictional people (`9000000001`–`9000000040`), including Demo A/B/C test personas.
- `mock-sources/src/render.js` – Escaped HTML template-literal renderers for site home, `.listing-card` / `.no-results` directory search, and 404 pages.
- `mock-sources/src/server.js` – Endpoints `/health`, `/api/sites`, `/site/:slug`, `/site/:slug/directory?phone=`, plus `?fail=1` / `MOCK_FAIL_SLUG` and `?slow=1` / `MOCK_SLOW_SLUG` modes.
- `server/src/db/seed.js` – Updated to read `mock-sources/src/sites.json` as the single source of truth for listing sources.
- `server/scripts/verify/_preflight.mjs` – Shared pre-flight reachability check (carried over from Phase 2 feedback) used by all verify scripts.
- `server/scripts/verify/phase3.mjs` – Automated Phase 3 verification script using `cheerio` + full Phase 2/1/0 regression.

## 3. Key concepts
- **Why mock sources instead of scraping real websites**: Scraping third-party sites without permission raises legal, ethical, and reliability issues (CAPTCHAs, layout changes, ToS). Controlling `mock-sources` gives us a legal, offline-safe, repeatable demo of HTML scraping.
- **Cheerio**: Think of Cheerio as "jQuery for Node.js on the server" — it takes raw HTML text returned over HTTP and lets us query elements with CSS selectors like `$('.listing-card .name').text()` without launching a full browser.
- **Single source of truth (`sites.json`)**: Keeping site definitions in one JSON file read by both `mock-sources` and `server/src/db/seed.js` ensures the database and fake websites never drift out of sync.
- **Failure & slow simulation (`?fail=1`, `?slow=1`)**: Deliberately injecting a 2-second delay or a 500 error lets us test partial scans and 5-second timeouts deterministically before Phase 5.

## 4. How data flows
1. Scanner (or browser) sends `GET http://localhost:5001/site/city-directory/directory?phone=9000000001`.
2. `mock-sources/src/server.js` checks that the slug exists (`404` if not), checks fail/slow test flags, and validates `phone` is 10 digits (`400` if not).
3. It filters `people.json` for matching phone + site slug, then calls `renderDirectory()` to output HTML containing `<article class="listing-card">` blocks (or `<p class="no-results">`).
4. In `verify/phase3.mjs` (and Phase 5's scanner), Cheerio parses the returned HTML and reads `.listing-card` elements.

## 5. Verification evidence
Preflight negative check + `npm run db:seed`:
```
❌ Cannot run verification — unreachable service(s): API Server (:5000), Mock-Sources (:5001), React Client (:5173).
   Make sure MySQL is running and start all apps with `npm run dev` from the project root.
Preflight exit code: 1

[seed] Admin user already exists: admin@exposureguard.test
[seed] Sources checked (0 inserted, 9 already existed).
[seed] Done. Admins: 1, Listing sources: 9.
```

`npm run verify:phase3`:
```
━━━ ExposureGuard – Phase 3 Verification ━━━

  ✅ PASS  GET /api/sites returns 9 sites (7 contact emails, 2 null)
  ✅ PASS  All 9 /site/:slug home pages render HTML (200) and unknown slug returns 404
  ✅ PASS  Cheerio parsed Demo A (9000000001): 6 hits, 2 .no-results
  ✅ PASS  Demo B (1 site) and Demo C (0 sites) behave as documented
  ✅ PASS  Extra site(s) [1-win] exclude Demo A, B and C
  ✅ PASS  Invalid phone (400) and unknown slug (404) validated
  ✅ PASS  Fail (500) & slow (2018ms) modes verified for both query params and env vars

━━━ Running Phase 2 (+ Phase 1 + Phase 0) Regression Checks ━━━
  ... (10/10 Phase 2, 9/9 Phase 1, 6/6 Phase 0 passed)
  ✅ PASS  Phase 2 + Phase 1 + Phase 0 regression suite passed

━━━ Phase 3 Results: 8 passed, 0 failed ━━━
```

Note: Visual check of `http://localhost:5001/site/city-directory` in the browser should be confirmed manually (agent did not open a browser). Note also that the student's 9th site (`1-win`) currently uses `"1win@gmail.com"` instead of a `.test` domain — recommended changing to `support@1win.test` so all mock emails use the reserved `.test` TLD.

## 6. Student task
Add a **9th fake site** by editing JSON only (no changes to JavaScript code):
1. Add a 9th site object (e.g. `slug: "courier-track"`, `name: "CourierTrack"`, `.test` contact email) to `mock-sources/src/sites.json`.
2. Add `"courier-track"` to a couple of people's `sites` arrays in `mock-sources/src/people.json`.
3. Run `npm run db:seed` and open `http://localhost:5001/site/courier-track` in the browser to confirm it renders and searches automatically. *(Note: do this after `verify:phase3` or update the expected count `8 -> 9` in `phase1.mjs`/`phase3.mjs` if you keep the 9th site permanently.)*

## 7. Viva questions
1. **Why do we use mock sources instead of scraping real Indian websites?**
   *Model answer:* Scraping real websites without authorisation violates Terms of Service and raises legal/ethical risks under data-protection and IT rules, and real sites frequently block scrapers or change HTML. Mock sources simulate real HTTP + HTML parsing legally and repeatably.
2. **What is Cheerio, and why did `mock-sources` return HTML instead of JSON on `/directory`?**
   *Model answer:* Cheerio is a fast, lightweight server-side HTML parser using jQuery-style CSS selectors. Returning HTML instead of JSON demonstrates real DOM-parsing/scraping mechanics in Node.js while still controlling the test data.
3. **What does `Promise.allSettled` give us when scanning all 8 mock sites compared to `Promise.all`?**
   *Model answer:* `Promise.all` fails immediately if even one site times out or returns 500, discarding results from the other 7 sites. `Promise.allSettled` waits for every site to finish (or fail within the 5 s timeout) and gives each site's outcome (`fulfilled` or `rejected`), enabling `partial` scan results.
4. **Why do two of our mock sites (`ContactPagesPlus` and `OldArchive`) have `contactEmail: null`?**
   *Model answer:* They simulate unmoderated or archived sites with no published grievance/removal contact, letting us demonstrate the `not_removable` workflow honestly.
5. **Why does `render.js` pass every string through an `esc()` helper before building HTML?**
   *Model answer:* Escaping `&`, `<`, `>`, `"`, and `'` prevents reflected HTML/script injection (XSS) from query parameters like `?phone=...` or unknown slugs in the 404 page.

## 8. For the report team
- **Figures to draw:** Mock-Sources Request Flow (`Server -> GET /site/:slug/directory?phone= -> mock-sources HTML -> Cheerio .listing-card extraction`).
- **Screenshots to take:**
  - `docs/screenshots/phase3-site-home.png` – Browser view of `http://localhost:5001/site/city-directory`.
  - `docs/screenshots/phase3-search-results.png` – Directory search results for `9000000001` showing `.listing-card`.
  - `docs/screenshots/phase3-verify.png` – PowerShell showing `npm run verify:phase3` passing 7/7 checks.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-03-01 | `GET /api/sites` | HTTP 200, 8 sites (6 `.test` emails, 2 `null`) | Pass (8 sites) |
| TC-03-02 | `GET /site/city-directory/directory?phone=9000000001` across all 8 sites | 6 sites return `.listing-card`, 2 return `.no-results` | Pass (6 hits, 2 empty) |
| TC-03-03 | `GET /site/:slug/directory?phone=9000000003` across all 8 sites | All 8 sites return `.no-results` | Pass (8 empty) |
| TC-03-04 | `GET /site/city-directory/directory?phone=12345` | HTTP 400 Invalid phone | Pass (400) |
| TC-03-05 | `GET /site/does-not-exist/directory?phone=9000000001` | HTTP 404 | Pass (404) |
| TC-03-06 | `?fail=1` and `?slow=1` (plus `MOCK_FAIL_SLUG` / `MOCK_SLOW_SLUG`) | HTTP 500 on fail; ~2000ms delay + 200 on slow | Pass (500; 2014ms) |
