# Phase 3 – Mock sources

**Goal**: The fake internet exists, returns real HTML, and is covered by tests.

## Build
1. `mock-sources/src/people.json` (~40 fictional people incl. demo A/B/C) and `sites.json` (8 sites from `08-MOCK_SOURCES.md`).
2. `render.js`: HTML templates (template literals) - styled site home, directory results page with `.listing-card`, `.no-results`.
3. `server.js`: `/health`, `/site/:slug`, `/site/:slug/directory?phone=`, `/api/sites`; validates `phone` (10 digits); unknown slug -> 404 page; optional failure/slow modes via env (`MOCK_FAIL_SLUG`, `MOCK_SLOW_SLUG`).
4. Server seed script reads `/api/sites` OR uses the same JSON to keep sources in sync (choose one; document it).
5. `verify/phase3.mjs`.

## Verification script checks
- `/api/sites` returns 8 sites; 2 without contact email.
- Directory for `9000000001` returns >= 1 `.listing-card` on the expected sites and none on the others (parse with Cheerio in the script).
- Directory for `9000000003` returns `.no-results` on all sites.
- Invalid phone -> 400; unknown slug -> 404.
- Failure and slow modes behave as documented.

## Acceptance checklist
- [ ] Open `http://localhost:5001/site/city-directory` in browser: looks like a believable fake site
- [ ] Demo person A appears on exactly the planned 6 sites
- [ ] All data is clearly fictional; `.test` emails only
- [ ] `npm run verify:phase3` (+ regression) all PASS

## Student task
Add a 9th fake site by editing JSON only (no new code), re-run seed, and confirm it is scanned later in Phase 5.

## Viva prep
Why mock sources instead of real sites (legal, ethical, repeatability)? What is Cheerio? What does `Promise.allSettled` give us?
