# PrivacyShield: project context

VTU college mini project (B.E.). A web app that demonstrates how breach checkers
such as Have I Been Pwned work. The team must be able to explain every line in a viva.

## Background
People don't know whether their details have leaked, and in India get many spam loan and
card calls. The team's inspiration is a short video proposing a data removal service:
find where your details appear, choose what to remove, track it on one dashboard.
We never promise to erase all leaks or stop spam calls.
Team of 2-3, about 7 days, started 26 November 2026. Deliverables: working MVP,
report, slides, demo script, viva.

## Goal
A working MVP using free services only: check, then track removal. The scanner is optional.

## Features
1. Password check: HIBP Pwned Passwords, called from the browser (SHA-1, 5-char prefix).
2. Email check: XposedOrNot, called by Flask for the logged-in user's own email only.
3. Phone breach check: local synthetic MySQL index (SHA-256, 2-char prefix).
4. Phone on websites: search links the user opens; they record what they find.
5. Login by email one-time code (no SMS).
6. Removal dashboard: draft a request, track status, show counts.
7. Risk score 0-100, advice, "How leaks happen" page.
8. Optional, only if time remains: text/file scanner with masking.
Also keep an offline demo mode that uses only synthetic data.

## Hard rules (never break; stop and ask if a task conflicts)
- Local index data is synthetic (Faker). Never download or store real leaked datasets.
- Only free services: HIBP Pwned Passwords and XposedOrNot. No paid APIs.
- Users check only their own details. No automated scraping of websites or search engines.
- Email checks only for the verified, logged-in email. Tell the user it goes to XposedOrNot.
- Never log or store raw passwords, emails, phones or files. Do not log outbound URLs
  (the XposedOrNot URL contains the email).
- Passwords never leave the browser; only the 5-char prefix is sent to HIBP.
- The app never sends removal requests. It drafts them in the browser.
- The only email the app sends is the login code, to the user's own address.
- Secrets (Gmail app password, HMAC key, session key) live in .env.

## Stack (replaces the earlier SQLite + Jinja plan)
- Frontend: React 19, React Router, Tailwind CSS 4, Vite. JavaScript, not TypeScript.
- Backend: Python 3.10+, Flask, PyMySQL (no ORM). Database: MySQL 8.
- Faker, pytest, python-dotenv. Flask-Limiter is added on Day 6.
- Browser hashing: `crypto.subtle`. Server: `hashlib`.

## Layout
    backend/  app.py, config.py, db/ (schema.sql, connection.py),
              services/ (hashing.py, seed_data.py), tests/
    frontend/ vite.config.js (proxies /api to :5000), src/ (App.jsx, pages/, components/)
Planned services: auth_service.py, email_check.py, range_service.py, risk.py, removal_service.py.

## Commands
- Backend (in `backend/`, venv active): `pip install -r requirements.txt`,
  `python -m services.seed_data` (RESETS all tables), `python app.py`, `pytest`
- Frontend (in `frontend/`): `npm install`, `npm run dev`, `npm run build`

## Pages
Existing routes: `/` Check, `/scan`, `/breaches` (working), `/requests`, `/about`
(others are placeholders). Add `/login`; `/requests` becomes the removal dashboard.
Banner currently says all data is synthetic: change it on Day 2 so each result is
labelled "live" or "demo data". Password checking needs no login.

## Screen design
Reference for structure only: https://leakcheck.io/. Do not copy its text, art, logo or
numbers, and never invent statistics or compliance claims.

Public landing page, in order:
1. Hero: one question to the visitor, a check box, short privacy line.
2. Problem: leaked details lead to spam calls and account takeover.
3. Solution as three steps: Check, Act, Track.
4. Feature cards that reveal on scroll: password, email, phone, removal tracking.
5. "What happens to your data": animate hash -> prefix -> local match.
6. Honest limits, FAQ, call to action. No pricing section.

Our own dashboard idea (removal tracker): count tiles (tracked, pending, removed, not
removable) and one row per finding with a progress line Found -> Drafted -> Sent ->
Removed or Not removable, showing the next action.

Animations: subtle CSS/Tailwind transitions; ask before adding an animation library;
respect prefers-reduced-motion; must work on phones.

## Existing code to know
- Seeder: 5 companies (ShopEasy, FoodDash, EduLearn, FitTrack, GameZone), 400 rows each,
  fixed seed 42. Demo email is in the first three; demo phone in ShopEasy and FoodDash.
- Leftovers from the earlier plan, to update when their day comes: README.md, the
  `removal_requests` table in schema.sql, and the Scan page.

## Database
Built: breaches, leaked_records (hash columns indexed), removal_requests (to be replaced).
Planned:
- users(id, email_hmac, created_at)
- otp_codes(email_hmac, code_hash, expires_at, attempts)
- removal_items(id UUID, user_id, source_type breach|listing, source_name, id_type,
  identifier_hmac, status, created_at, updated_at)
Never store a listing URL (it may contain the number); store the site name.

Local index hashes: SHA-1 uppercase hex; SHA-256 lowercase hex.
Normalise first: email = trim + lowercase; phone = digits only, last 10.
The browser must match `backend/services/hashing.py`.

## API contract
Built: GET /api/health, GET /api/breaches.
Planned (login required except auth):
- POST /api/auth/request-code {email}; POST /api/auth/verify {email, code}; POST /api/auth/logout
- GET /api/email-check (uses the session's email; keep it in the signed session only)
- GET /api/identifier/range/<prefix2> -> [{suffix, breach_ids}]
- GET, POST /api/removals; PATCH /api/removals/<id> {status}; users see only their own
- POST /api/risk -> {score, band, advice[]}
Validate all input (400 on bad input). Rate limit, especially code requests and lookups.

## Rules of logic
- Login code: 6 random digits (`secrets`), 5 minutes, 5 attempts, single use, stored hashed.
- XposedOrNot: GET https://api.xposedornot.com/v1/check-email/{email}. Success has
  `breaches` (list inside a list). "Not found" or 404 means no breaches. 429 means limit
  reached: show a clear message, never "no breaches". Limits per IP: 2/s, 25/h, 100/day.
  Cache briefly in memory.
- Listing status: Found, Drafted, Sent, Removed, Not removable (user updates it).
  Pending count = Sent. Synthetic breaches use a simulated timer, labelled as demo.
- Do not claim a legal right to erasure in drafts; word them as a request.
- Risk: password found +40 (+10 if count high); email found +15 and 5 per breach
  (max 15); phone same; breach had passwords +10. Cap 100.
  Bands: 0-29 Low, 30-59 Medium, 60-100 High.

- HIBP: GET https://api.pwnedpasswords.com/range/{5 hex} returns lines `SUFFIX:COUNT`.
  The browser matches the 35-char suffix. "Count high" means above 100 (our own choice).
- Search links: built in the browser for the user's number in quotes, in common formats
  (10 digits, +91). Say that clicking sends the number to that search engine. The server
  never receives these links.
- Removal draft: Subject "Request for deletion of my personal data". Body: site or
  company name, id type and value, ask to delete it and confirm in writing, user's name.
  Show beside it: change password, enable 2FA, revoke app permissions, report spam
  through 1909 or Sanchar Saathi.
- Offline demo mode (agreed): a setting that checks password and email against the local
  index instead of HIBP and XposedOrNot, with every result labelled "demo data".
- Advice: rule-based, from which of password, email and phone were found.
- Scanner (optional): phone `(?:\+91[\-\s]?|0)?[6-9]\d{9}`, email
  `[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}`; mask as `98xxxxxx10`,
  `j***@gmail.com`; POST /api/scan, in memory only.

## Demo values (local index only)
demo@example.com, 9876543210, password123

## Conventions
- Small functions with docstrings; type hints where easy; one responsibility per service file.
- Config and secrets only through `config.py` and environment variables.
- Every service function gets at least one pytest test.
- Comments explain why. Prefer readable code over clever code. No new dependency without asking.

## Limitations (state honestly)
Phone breach results are synthetic. Unsalted phone hashes can be brute-forced. Phone
numbers are not verified. Removal cannot be confirmed automatically. Live checks depend
on internet and third-party limits.

## Build status
- [x] Day 1: skeleton, schema, Faker seed, /api/breaches and its page
- [ ] Day 2: password check with HIBP
- [ ] Day 3: email code login and XposedOrNot email check
- [ ] Day 4: phone lookup and search links
- [ ] Day 5: removal dashboard
- [ ] Day 6: risk score, explainer, tests, rate limit, README
- [ ] Day 7: report, PPT, demo script, viva prep

## How to work here
Do one day or module at a time. Show the plan first. After coding, run the tests,
then explain what changed and why in plain language. Update Build status.
