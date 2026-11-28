# 08 – Mock Sources (the fake "internet")

Purpose: simulate public listing websites so phone scanning is safe, repeatable and demonstrable. **All data is fictional.** Numbers use obviously test patterns. Nothing here contacts a real site or person.

## Service
`mock-sources/` – small Express app on **:5001**. It serves 8 fake sites under `/site/:slug`.

| Slug | Name | Contact email (for erasure) | Notes |
|---|---|---|---|
| city-directory | CityDirectory | removal@citydirectory.test | most records |
| job-board | JobBoardIndia | privacy@jobboard.test | |
| loan-leads | LoanLeadsHub | optout@loanleads.test | |
| property-list | PropertyListings | grievance@propertylist.test | |
| alumni-book | AlumniBook | support@alumnibook.test | |
| classifieds | ClassifiedsMart | help@classifieds.test | |
| contact-pages | ContactPagesPlus | *(none)* | -> Not removable |
| old-archive | OldArchive | *(none)* | -> Not removable |

`.test` is a reserved TLD, so these addresses can never be real. In development, all mail goes to an Ethereal test inbox anyway.

## Endpoints
- `GET /health` -> `{ok:true}`
- `GET /site/:slug` -> a styled home page (nice for demos and screenshots)
- `GET /site/:slug/directory?phone=<10 digits>` -> **HTML** page. If the number exists in that site's records it contains one or more `<article class="listing-card" data-id="...">` blocks with `.name`, `.phone`, `.city`. If not, it contains `<p class="no-results">`.
- `GET /api/sites` -> list of sites (slug, name, contactEmail) used by the seed script.
HTML is intentional: the scanner must parse real HTML with Cheerio, which shows web-scraping skill without touching real websites.

## Data (`people.json`)
~40 fictional people: `{ id, name, phone, email, city, sites: ["city-directory","loan-leads", ...] }`.
Phone numbers: 10 digits starting 6-9, from a documented fake range (for example 9000000001 ... 9000000040). Include:
- **Demo person A** `9000000001`: appears on 6 sites (5 removable + 1 not removable) -> matches the "9 tracked" style demo.
- **Demo person B** `9000000002`: appears on 1 site.
- **Demo person C** `9000000003`: appears on 0 sites (tests the empty state).
- One site that is slow (2 s) and one that fails with HTTP 500 on a flag (`?fail=1` or env `MOCK_FAIL_SLUG`) to test partial scans.

## Scanner contract (server side, `listingScan.service.js`)
1. Load active sources where `type='listing'`.
2. For each, `axios.get(MOCK_SOURCES_URL + '/site/' + slug + '/directory', { params:{phone}, timeout:5000 })` using `Promise.allSettled`.
3. Parse with Cheerio: each `.listing-card` is a hit. Build `maskedSnippet` from the phone only (`+91 XXXXX XX001`). Never store the raw page.
4. Failed/timeout sources are counted; scan status becomes `partial` if some failed, `failed` if all failed.

## Using it for the demo script
Log in as the demo user, add phone `9000000001` (fictional), verify with dev OTP, scan, see 6 findings, authorise 5, show emails in the Ethereal preview, log in as admin, mark 3 Removed, 2 left Pending, show dashboard counts.
