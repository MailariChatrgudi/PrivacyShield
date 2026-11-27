# External & Service Integrations

**Analysis Date:** 2026-11-27

## Active Integrations

### MySQL 8 Database
- **Connector:** `PyMySQL` (`backend/db/connection.py` -> `get_connection(use_database=True)`).
- **Config:** `Config.DB_HOST`, `Config.DB_PORT`, `Config.DB_USER`, `Config.DB_PASSWORD`, `Config.DB_NAME` (`backend/config.py`).
- **Usage:**
  - `backend/services/seed_data.py` creates/resets the database from `backend/db/schema.sql` and inserts 5 synthetic breaches and 2,000 `leaked_records`.
  - `backend/app.py` queries `breaches` for `GET /api/breaches`.
  - Unhandled `pymysql.MySQLError` exceptions are caught globally and return `503 {"error": "Database unavailable"}`.

### Vite Dev Proxy
- **Config:** `frontend/vite.config.js` proxies `/api` requests to `http://127.0.0.1:5000`, giving browser and API a single origin without CORS headers during local development.

## Planned Integrations (`AGENTS.md`)

### Have I Been Pwned (HIBP) Pwned Passwords API (Day 2)
- **Endpoint:** `GET https://api.pwnedpasswords.com/range/{5_hex_chars}`
- **Caller:** Browser directly (passwords never leave the browser).
- **Protocol:** k-anonymity using uppercase SHA-1 prefix (5 hex characters); browser matches the remaining 35-character suffix locally against `SUFFIX:COUNT` lines.
- **Offline fallback:** Local synthetic `leaked_records` index when offline demo mode is enabled.

### XposedOrNot Email Breach API (Day 3)
- **Endpoint:** `GET https://api.xposedornot.com/v1/check-email/{email}`
- **Caller:** Flask backend only, strictly for the verified logged-in user's session email.
- **Rate Limits & Errors:** IP limits of 2/s, 25/h, 100/day; `404` / `"Not found"` indicates no breaches; `429` must surface a clear rate-limit message (never "no breaches"). Outbound URLs must never be logged because they contain the raw email.

### Email OTP Delivery (Day 3)
- **Purpose:** Send 6-digit login OTP to the user's own email address (only outbound email allowed by hard rules).
- **Secrets:** Gmail app password, HMAC key, and session secret key planned for `backend/.env`.

### Search Engine Links for Phone Listings (Day 4)
- **Mechanism:** Constructed client-side in the browser for quoted 10-digit and `+91` formats; never sent to or scraped by the backend.
