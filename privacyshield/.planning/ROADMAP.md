# Roadmap — PrivacyShield

Aligned with the 7-day plan in `AGENTS.md`. Each phase corresponds to one day/module and preserves all hard privacy rules.

| Phase | Name | Goal | Requirements | Status |
|---|---|---|---|---|
| 1 | Skeleton, Synthetic Index & Breaches Page | Working Flask + MySQL + React foundation and seeded synthetic breach catalogue | INDX-01, INDX-02, INDX-03, INDX-04 | Complete |
| 2 | Password Check & Landing Page | Client-side HIBP k-anonymity password check, offline demo mode, and structured `/` landing page | PWD-01, PWD-02, PWD-03, UI-01 | Pending |
| 3 | Email OTP Login & XposedOrNot Check | Passwordless email OTP auth (`/login`) and session-scoped XposedOrNot breach lookup | AUTH-01, AUTH-02, EML-01, EML-02 | Pending |
| 4 | Phone Range Lookup & Search Links | 2-char hex prefix range API, browser phone hashing, and client-side search engine links | PHN-01, PHN-02, PHN-03 | Pending |
| 5 | Removal Tracking Dashboard | Authenticated removal tracker (`/requests`), status workflow, and browser draft generator | REM-01, REM-02, REM-03 | Pending |
| 6 | Risk Score, Explainer & Hardening | Risk scoring API, `/about` explainer, `Flask-Limiter`, full `pytest` coverage, and cleanup | RISK-01, UI-02, SEC-01, TEST-01 | Pending |
| 7 | Report, Slides, Demo & Viva Prep | Final college mini-project report, PPT, demo script, and viva Q&A readiness | DOCS-01 | Pending |

## Phase Details

### Phase 1: Skeleton, Synthetic Index & Breaches Page *(Complete)*
- **Delivered:** `backend/app.py` (`/api/health`, `/api/breaches`), `backend/db/schema.sql`, `backend/db/connection.py`, `backend/services/hashing.py`, `backend/services/seed_data.py` (5 breaches x 400 synthetic rows), `backend/tests/test_seed.py` (6 passing unit tests), and `frontend/` React + Tailwind shell with working `/breaches` page.

### Phase 2: Password Check & Public Landing Page
- **Scope:** Implement browser-side SHA-1 hashing (`crypto.subtle`), live HIBP range query (`5`-char prefix), offline synthetic password range fallback (`range_service.py` or password prefix endpoint), `"live"` vs `"demo data"` result badges (replacing static banner in `App.jsx`), and the structured landing page on `/` (`Check.jsx`).
- **Verification:** `pytest` for backend prefix matching + `npm run build` + privacy check (passwords never leave browser).

### Phase 3: Email OTP Login & XposedOrNot Check
- **Scope:** Add `users` and `otp_codes` to `schema.sql`, implement `auth_service.py` and `email_check.py`, add `/api/auth/*` and `/api/email-check` routes, build `/login` page, and integrate XposedOrNot (`404`/`429` handling, brief memory cache, offline demo mode).
- **Verification:** `pytest` for OTP lifecycle, attempt limits, and XposedOrNot response/error handling (mocked HTTP) + privacy check (no logged emails or outbound URLs).

### Phase 4: Phone Range Lookup & Search Links
- **Scope:** Implement `GET /api/identifier/range/<prefix2>` in `range_service.py` with strict 2-hex validation, client-side phone normalisation (`digits[-10:]`) + SHA-256 matching, and client-side quoted search links (`10 digits`, `+91`).
- **Verification:** `pytest` for range validation/SQL lookup + `npm run build` + privacy check (never store listing URLs).

### Phase 5: Removal Tracking Dashboard
- **Scope:** Replace `removal_requests` with `removal_items` in `schema.sql`, build `removal_service.py` and `/api/removals*` endpoints, build `/requests` (`Requests.jsx`) with count tiles, progress bars, simulated synthetic breach timer, client-side deletion draft text, and security action checklist.
- **Verification:** `pytest` for ownership isolation and status transitions + privacy check (only `identifier_hmac` stored, no emails sent).

### Phase 6: Risk Score, Explainer, Hardening & Docs
- **Scope:** Implement `risk.py` (`POST /api/risk`), build `/about` (`About.jsx`), add `Flask-Limiter`, remove `connection.py` debug prints, sanitize `backend/.env.example`, update `README.md`, and run `privacy-review` across the whole codebase.
- **Verification:** Full `pytest` suite passing, `npm run build` passing, privacy checklist clean.

### Phase 7: Report, Slides, Demo Script & Viva Prep
- **Scope:** Produce final deliverables (report, PPT, live/offline demo script, and viva explanation notes using `.agents/skills/explain-code/SKILL.md`).
- **Optional extension (if time remains):** In-memory scanner (`POST /api/scan`) and `Scan.jsx` masking UI (`OPT-01`).
