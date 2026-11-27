# Testing Strategy & Current Coverage

**Analysis Date:** 2026-11-27

## Test Setup
- **Framework:** `pytest>=8`
- **Configuration:** `backend/pytest.ini`
  ```ini
  [pytest]
  pythonpath = .
  testpaths = tests
  ```
- **Run command:** From `backend/` (with virtual environment active): `pytest`

## Existing Tests (`backend/tests/test_seed.py`)
Pure unit tests requiring no running MySQL server:
- `test_email_normalisation` — verifies whitespace trim and lowercasing
- `test_phone_normalisation` — verifies `+91` / `0` / hyphen stripping to last 10 digits
- `test_known_hashes` — verifies uppercase SHA-1 (`"password"`) and 64-char SHA-256 output
- `test_dataset_size_and_demo_user` — verifies 5 breaches, 2,000 total rows, and deterministic demo email/password presence
- `test_records_match_data_classes` — verifies non-null hash columns strictly match each breach's `data_classes`
- `test_contacts_use_reserved_domain` — verifies all synthetic breach contact emails use `.example`

## Gaps & Planned Testing
- **API routes (`backend/app.py`):** No automated tests yet for `/api/health`, `/api/breaches`, or `503` MySQL error handling.
- **Database integration:** `create_database()` and `load()` in `backend/services/seed_data.py` and `backend/db/connection.py` have no automated tests.
- **Planned services (Days 2–6):** Every planned service (`auth_service.py`, `email_check.py`, `range_service.py`, `risk.py`, `removal_service.py`) requires unit tests per `AGENTS.md`.
- **Frontend:** No JS test runner (Vitest/Jest) configured; verification currently relies on `npm run build` and manual browser checks.
