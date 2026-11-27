# Technical Concerns, Leftovers & Limitations

**Analysis Date:** 2026-11-27

## Immediate Codebase Issues Observed
1. **Debug print statements in `backend/db/connection.py`:** Lines 7–8 execute `print("config: ", Config)` and `print("config.DB_HOST: ", Config.DB_HOST)` at module import time. Should be removed during cleanup.
2. **Non-placeholder password in `backend/.env.example`:** Line 4 contains `DB_PASSWORD='Mailari@2026#Dev'` and line 3 sets `DB_USER=root`, whereas `README.md` instructs creating a `'privacyshield'` user with `'change-me'` and `backend/config.py` defaults `DB_USER` to `"privacyshield"` and `DB_HOST` to `"127.0.0.1"`. `.env.example` should use safe placeholder credentials and document upcoming Day 3/5 secrets (`SECRET_KEY`, `HMAC_KEY`, Gmail SMTP credentials).
3. **Host/config mismatch:** `backend/config.py` defaults `DB_HOST` to `"127.0.0.1"`, while `.env.example` uses `localhost`.

## Leftovers from Earlier SQLite/Jinja Plan (`AGENTS.md`)
1. **`backend/db/schema.sql` (`removal_requests` table):** Still reflects the older breach-only schema (`breach_id`, `identifier_sha256`). Needs replacement with `users`, `otp_codes`, and `removal_items` (supporting both `breach` and `listing` sources, `identifier_hmac`, and status workflow).
2. **`README.md` vs `AGENTS.md` build status divergence:** `README.md` lists Day 2 as password range API + browser hashing, Day 3 as email/phone range API, and Day 4 as scanner/masking/file upload. `AGENTS.md` is the authoritative updated plan (Day 2: HIBP password check; Day 3: email OTP login + XposedOrNot; Day 4: phone range lookup + search links; Day 5: removal dashboard; Day 6: risk score, explainer, tests, rate limit, README; Day 7: report, PPT, demo script, viva).
3. **`frontend/src/pages/Scan.jsx`:** Marked Day 4 in UI, whereas `AGENTS.md` marks text/file scanner as optional only if time remains.
4. **Banner in `frontend/src/App.jsx`:** Static amber banner says `"Demo project: all breach data is synthetic."` `AGENTS.md` specifies updating this on Day 2 so each result clearly labels `"live"` vs `"demo data"`.

## Security, Privacy & Operational Risks
- **No rate limiting yet:** `Flask-Limiter` is planned for Day 6; must protect OTP request/verify and range endpoints before demo/release.
- **No input validation on upcoming range/API endpoints yet:** Upcoming `/api/identifier/range/<prefix2>` and auth/removal routes must enforce strict hex/email/status validation (`400` on bad input) and parameterized SQL.
- **Inherited project limitations (`AGENTS.md`):**
  - Local phone breach index is synthetic; unsalted SHA-256 phone hashes are theoretically brute-forceable.
  - Phone numbers are not verified via SMS OTP.
  - Data removal cannot be confirmed automatically; users update statuses manually (synthetic breaches simulate progress).
  - Live password/email checks depend on internet access and third-party rate limits (especially XposedOrNot: 2/s, 25/h, 100/day).
