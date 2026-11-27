# System Architecture

**Analysis Date:** 2026-11-27

## High-Level Overview
PrivacyShield is a decoupled two-tier web application (React SPA + Flask JSON API) backed by MySQL 8, designed around strict privacy boundaries where raw sensitive identifiers are hashed before storage or lookup (`AGENTS.md`).

```
[React SPA :5173]  --(/api proxy)-->  [Flask API :5000]  --PyMySQL-->  [MySQL 8]
       |                                     |
       +-- (Planned) HIBP Range API          +-- (Planned) XposedOrNot API
```

## Implemented Components

### Backend (`backend/`)
- **Entrypoint (`backend/app.py`):** `create_app()` factory exposes:
  - `GET /api/health` -> `{"status": "ok"}`
  - `GET /api/breaches` -> JSON list of synthetic breaches ordered by `breach_date DESC`
  - Global error handler for `pymysql.MySQLError` -> `503 {"error": "Database unavailable"}`
- **Configuration (`backend/config.py`):** Reads `backend/.env` via `python-dotenv` into `Config` class attributes.
- **Database Layer (`backend/db/`):**
  - `connection.py`: Provides `get_connection(use_database=True)` returning a `DictCursor` PyMySQL connection.
  - `schema.sql`: Defines `breaches`, `leaked_records` (with indexed `email_sha256`, `phone_sha256`, `pwd_sha1`), and `removal_requests` (marked in `AGENTS.md` to be replaced by `users`, `otp_codes`, and `removal_items`).
- **Services (`backend/services/`):**
  - `hashing.py`: Pure normalisation and hashing helpers (`normalise_email`, `normalise_phone`, `sha256_hex`, `sha1_hex`).
  - `seed_data.py`: Deterministic dataset generator (`seed=42`, `Faker("en_IN")`) producing 5 breaches x 400 rows = 2,000 synthetic leaked records, including predictable demo user entries.

### Frontend (`frontend/src/`)
- **Routing (`App.jsx`, `main.jsx`):** `BrowserRouter` wrapping `Navbar`, a synthetic-data warning banner, and 5 routes:
  - `/` (`Check.jsx`) — placeholder (`ComingSoon` Day 2)
  - `/scan` (`Scan.jsx`) — placeholder (`ComingSoon` Day 4)
  - `/breaches` (`Breaches.jsx`) — live view fetching `/api/breaches` and rendering breach cards
  - `/requests` (`Requests.jsx`) — placeholder (`ComingSoon` Day 5)
  - `/about` (`About.jsx`) — placeholder (`ComingSoon` Day 6)

## Planned Architecture (`AGENTS.md`)
- **Backend services to add:** `auth_service.py`, `email_check.py`, `range_service.py`, `risk.py`, `removal_service.py`.
- **Database tables to add/replace:** `users(id, email_hmac, created_at)`, `otp_codes(email_hmac, code_hash, expires_at, attempts)`, `removal_items(id, user_id, source_type, source_name, id_type, identifier_hmac, status, created_at, updated_at)` replacing `removal_requests`.
- **Frontend route to add:** `/login` for email OTP authentication; `/requests` becomes the user's removal dashboard; `/` becomes the public landing + check experience.
