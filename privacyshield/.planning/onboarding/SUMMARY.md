# Onboarding Summary — PrivacyShield

**Onboarded:** 2026-11-27
**Project Root:** `privacyshield/`

## What Was Learned
- **Project:** PrivacyShield is a 7-day VTU B.E. mini project demonstrating hash-based breach checking (HIBP k-anonymity for passwords, XposedOrNot for verified user emails, local synthetic MySQL index for phones) and client-side data removal tracking.
- **Current Build State (Day 1 Complete):**
  - **Backend (`backend/`):** Flask factory (`app.py`) with `GET /api/health` and `GET /api/breaches`, PyMySQL connection (`db/connection.py`), MySQL schema (`db/schema.sql`), normalisation/hashing helpers (`services/hashing.py`), deterministic Faker seeder (`services/seed_data.py` — 5 synthetic breaches x 400 rows = 2,000 rows), and 6 passing unit tests (`tests/test_seed.py`).
  - **Frontend (`frontend/`):** React 19 + Vite + Tailwind CSS 4 shell with `Navbar`, `/api` proxy, working `/breaches` page, and placeholders (`ComingSoon.jsx`) for `/`, `/scan`, `/requests`, and `/about`.
- **Authoritative Spec & Leftovers:**
  - `AGENTS.md` defines the authoritative 7-day roadmap, API contract, schema additions (`users`, `otp_codes`, `removal_items`), and hard privacy rules.
  - Reconciled leftovers from the earlier plan: `README.md` build status, legacy `removal_requests` table in `backend/db/schema.sql`, and Day 4 labelling on `frontend/src/pages/Scan.jsx` (optional in `AGENTS.md`).
  - Hygiene items flagged in `.planning/codebase/CONCERNS.md`: debug `print()` calls in `backend/db/connection.py`, non-placeholder password in `backend/.env.example`, and no `.git` repository initialized yet.

## Artifacts Created

### Codebase Map (`.planning/codebase/`)
- [STACK.md](../codebase/STACK.md)
- [INTEGRATIONS.md](../codebase/INTEGRATIONS.md)
- [ARCHITECTURE.md](../codebase/ARCHITECTURE.md)
- [STRUCTURE.md](../codebase/STRUCTURE.md)
- [CONVENTIONS.md](../codebase/CONVENTIONS.md)
- [TESTING.md](../codebase/TESTING.md)
- [CONCERNS.md](../codebase/CONCERNS.md)

### Planning Setup (`.planning/`)
- [config.json](../config.json)
- [PROJECT.md](../PROJECT.md)
- [REQUIREMENTS.md](../REQUIREMENTS.md)
- [ROADMAP.md](../ROADMAP.md)
- [STATE.md](../STATE.md)
- [SUMMARY.md](./SUMMARY.md) *(this file)*

## Recommended Next Step
Start planning Phase 2 (Day 2: HIBP password check, offline demo password mode, live/demo labelling, and the `/` landing page):

- `/gsd-discuss-phase 2` — clarify UI/demo behavior before planning, **or**
- `/gsd-plan-phase 2` — create the Phase 2 execution plan directly.
