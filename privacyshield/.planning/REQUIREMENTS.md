# Requirements — PrivacyShield MVP

*Source of truth: `AGENTS.md` (with `README.md` leftovers reconciled).*

## v1 Requirements

### Phase 1: Skeleton, Local Synthetic Index & Breaches Page *(Completed)*
- [x] **INDX-01:** MySQL 8 schema (`breaches`, `leaked_records`) with indexed `email_sha256`, `phone_sha256`, and `pwd_sha1` columns.
- [x] **INDX-02:** Deterministic `Faker("en_IN")` seeder (`seed=42`, 5 companies x 400 rows = 2,000 synthetic rows) with demo values (`demo@example.com`, `9876543210`, `password123`).
- [x] **INDX-03:** `GET /api/health` and `GET /api/breaches` returning JSON with safe `503` handling on MySQL errors.
- [x] **INDX-04:** React 19 + Vite + Tailwind CSS 4 shell with `Navbar`, `/api` dev proxy, and working `/breaches` page.

### Phase 2: Password Check & Public Landing Page *(Day 2)*
- [ ] **PWD-01:** Hash passwords client-side using `crypto.subtle` (uppercase SHA-1 hex matching `backend/services/hashing.py`); raw password never leaves the browser.
- [ ] **PWD-02:** Query HIBP Pwned Passwords range API (`GET https://api.pwnedpasswords.com/range/{5 hex}`) from the browser and match the 35-char suffix locally; flag counts > 100 as high.
- [ ] **PWD-03:** Support offline demo mode checking password prefix/suffix against the local synthetic index, with every result labelled `"live"` or `"demo data"` (replacing the static banner in `frontend/src/App.jsx`).
- [ ] **UI-01:** Build `/` (`Check.jsx`) following the structured landing layout (hero check box + privacy line, problem overview, 3-step Check/Act/Track solution, scroll-reveal feature cards, animated hash -> prefix -> match explainer, honest limits & FAQ; mobile-friendly, respects `prefers-reduced-motion`, no pricing section).

### Phase 3: Email OTP Login & XposedOrNot Email Check *(Day 3)*
- [ ] **AUTH-01:** Add `users(id, email_hmac, created_at)` and `otp_codes(email_hmac, code_hash, expires_at, attempts)` tables (`backend/db/schema.sql`).
- [ ] **AUTH-02:** Implement `auth_service.py` and `/api/auth/request-code`, `/api/auth/verify`, `/api/auth/logout` plus `/login` page: 6-digit `secrets` OTP, 5-minute expiry, max 5 attempts, single use, hashed storage, signed session holding email only in session.
- [ ] **EML-01:** Implement `email_check.py` and `GET /api/email-check` for the verified logged-in email only, calling `https://api.xposedornot.com/v1/check-email/{email}` with brief in-memory caching, clear handling of `404`/`"Not found"` vs `429` rate limit, user disclosure, and zero logging of raw email or outbound URLs.
- [ ] **EML-02:** Support offline demo mode for email checking against the local synthetic index, labelled `"demo data"`.

### Phase 4: Phone Range Lookup & Search Links *(Day 4)*
- [ ] **PHN-01:** Implement `range_service.py` and `GET /api/identifier/range/<prefix2>` with strict 2-hex-char validation (`400` on invalid input), parameterized SQL query, and `[{suffix, breach_ids}]` response.
- [ ] **PHN-02:** Normalise phone numbers in the browser (`digits[-10:]`) to match `backend/services/hashing.py`, compute SHA-256 via `crypto.subtle`, and match suffixes locally with `"demo data"` labelling.
- [ ] **PHN-03:** Generate client-side search engine links in the browser for quoted 10-digit and `+91` phone formats, warning the user that clicking sends the number to the search engine, and allowing users to log discovered sites manually without storing listing URLs.

### Phase 5: Removal Tracking Dashboard *(Day 5)*
- [ ] **REM-01:** Replace legacy `removal_requests` in `backend/db/schema.sql` with `removal_items(id UUID, user_id, source_type, source_name, id_type, identifier_hmac, status, created_at, updated_at)`.
- [ ] **REM-02:** Implement `removal_service.py` and authenticated `/api/removals` (`GET`, `POST`) and `/api/removals/<id>` (`PATCH {status}`) enforcing per-user ownership and status validation (`Found`, `Drafted`, `Sent`, `Removed`, `Not removable`).
- [ ] **REM-03:** Build `/requests` dashboard (`Requests.jsx`) with count tiles (`tracked`, `pending` = `Sent`, `removed`, `not removable`), per-finding progress bar, simulated progress timer for synthetic breaches (labelled demo), client-side deletion request draft generator (no legal erasure claim), and adjacent security checklist (password change, 2FA, app permissions, 1909 / Sanchar Saathi).

### Phase 6: Risk Score, Explainer, Hardening & Docs *(Day 6)*
- [ ] **RISK-01:** Implement `risk.py` and `POST /api/risk` returning `{score, band, advice[]}` (0–29 Low, 30–59 Medium, 60–100 High) using documented point rules and tailored advice.
- [ ] **UI-02:** Build `/about` (`About.jsx`) "How leaks happen" explainer, privacy guarantees, and honest limitations.
- [ ] **SEC-01:** Add `Flask-Limiter` rate limiting (especially OTP request/verify and range lookups), remove debug prints in `backend/db/connection.py`, sanitize `backend/.env.example`, and run full privacy review against `.agents/skills/privacy-review/SKILL.md`.
- [ ] **TEST-01:** Ensure every service function has `pytest` unit coverage and update `README.md` to match the final architecture and build status.

### Phase 7: Deliverables & Viva Preparation *(Day 7)*
- [ ] **DOCS-01:** Prepare project report, presentation slides (PPT), live + offline demo script, and viva Q&A notes.

## Optional / Deferred (Only If Time Remains)
- [ ] **OPT-01:** In-memory text/file PII scanner (`POST /api/scan`) with regex detection and masking (`98xxxxxx10`, `j***@gmail.com`) on `/scan` (`Scan.jsx`).

## Out of Scope
- Real leaked dataset ingestion or storage
- Paid breach intelligence APIs
- Automated web scraping or automated email sending for data removal
- SMS OTP verification
- TypeScript migration or ORM adoption

## Traceability
| Requirement | Phase | Status |
|---|---|---|
| INDX-01 .. INDX-04 | Phase 1 | Complete |
| PWD-01 .. PWD-03, UI-01 | Phase 2 | Pending |
| AUTH-01 .. AUTH-02, EML-01 .. EML-02 | Phase 3 | Pending |
| PHN-01 .. PHN-03 | Phase 4 | Pending |
| REM-01 .. REM-03 | Phase 5 | Pending |
| RISK-01, UI-02, SEC-01, TEST-01 | Phase 6 | Pending |
| DOCS-01 | Phase 7 | Pending |
| OPT-01 | Optional | Deferred |
