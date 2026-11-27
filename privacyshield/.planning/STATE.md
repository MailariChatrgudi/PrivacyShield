# Project State — PrivacyShield

**Last Updated:** 2026-11-27

## Current Position
- **Current Phase:** Phase 1 complete -> Ready for Phase 2 (Password Check & Public Landing Page)
- **Active Milestone:** MVP (Days 1–7)
- **Progress:** 1 / 7 phases complete (`INDX-01` through `INDX-04`)

## Verification Baseline
- `backend/`: `pytest -q` -> **6 passed** (`backend/tests/test_seed.py`) on 2026-11-27.
- `frontend/`: Not built/tested during onboarding; Day 1 `/breaches` page and placeholder routes verified by source inspection.

## Active Decisions & Constraints
- Authoritative specification is `AGENTS.md` (supersedes older SQLite/Jinja notes in `README.md`, `schema.sql`, and `Scan.jsx`).
- All code must remain plain JS (frontend) and Flask + raw PyMySQL (backend) with zero unapproved dependencies and strict adherence to Hard Privacy Rules.
- No `.git` repository is initialized yet (`git.initialized: false` in `.planning/config.json`).

## Known Cleanup Items Tracked for Upcoming Phases
- `backend/db/connection.py` lines 7–8 contain leftover `print("config: ...")` debug statements (schedule for cleanup in Phase 2 or Phase 6).
- `backend/.env.example` contains a non-placeholder password (`Mailari@2026#Dev`) and `DB_USER=root`; sanitize alongside `.env` key documentation in Phase 3/6.
- `backend/db/schema.sql` still defines legacy `removal_requests`; will be replaced across Phases 3 and 5.

## Next Recommended Action
Run `/gsd-discuss-phase 2` or `/gsd-plan-phase 2` to design and plan Phase 2 (HIBP password check, offline demo password mode, live/demo labelling, and the `/` landing page).
