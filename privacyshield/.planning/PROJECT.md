# PrivacyShield

## What This Is
PrivacyShield is a VTU college mini project (B.E.) demonstrating how hash-based data breach checkers (such as Have I Been Pwned) work and helping users track personal data removal requests from one dashboard. Built by a team of 2–3 over ~7 days (started 26 November 2026), every line of code must remain clean, modular, and explainable in a viva.

## Core Value
A working MVP using free services only: **check exposure (password, email, phone), act, and track removal** — with an offline synthetic demo mode and strict zero-raw-PII privacy guarantees.

## Target Users & Problem
People in India often don't know whether their credentials or phone numbers have leaked, leading to spam loan/card calls and account takeover. Users need a privacy-preserving way to check exposure, find public phone listings via client-side search links, draft deletion requests, and track removal progress without ever sending or storing raw secrets on a server.

## Technical Architecture & Constraints
- **Frontend:** React 19, React Router 7, Tailwind CSS 4, Vite (`frontend/`), plain JavaScript (no TypeScript). Uses Web Crypto (`crypto.subtle`) for client-side hashing.
- **Backend:** Python 3.10+, Flask, PyMySQL (no ORM), `hashlib`, `python-dotenv`, `Faker`, `pytest`; `Flask-Limiter` planned for Day 6 (`backend/`).
- **Database:** MySQL 8 (`InnoDB`, `utf8mb4`, fixed-length `ascii` hex columns).
- **No paid APIs:** Only HIBP Pwned Passwords (range API) and XposedOrNot (`check-email` API), plus offline synthetic demo fallback.
- **No automated scraping:** Phone listing discovery provides client-side search links that the user opens manually.

## Hard Rules (Non-Negotiable)
1. Local index data is synthetic (`Faker` only). Never download or store real leaked datasets.
2. Only free services: HIBP Pwned Passwords and XposedOrNot.
3. Users check only their own details. No automated scraping of websites or search engines.
4. Email checks run only for the verified, logged-in user's session email, and inform the user it queries XposedOrNot.
5. Never log or store raw passwords, emails, phones, or uploaded files. Never log outbound URLs (XposedOrNot URLs contain the email).
6. Passwords never leave the browser; only the 5-char SHA-1 prefix goes to HIBP.
7. The app never sends removal emails; drafts are generated in the browser. The only outbound email sent by the app is the 6-digit login OTP to the user's own address.
8. Secrets (Gmail app password, HMAC key, session key, DB credentials) live in `.env` and flow strictly through `backend/config.py`.
9. Every service function gets at least one `pytest` test. No new dependency without user approval.

## Key Context & Leftovers Identified During Onboarding
- `AGENTS.md` is the authoritative specification (replaces an earlier SQLite + Jinja plan).
- Existing leftovers to clean up as their phases execute:
  - `backend/db/schema.sql`: `removal_requests` table is from the older plan and will be replaced by `users`, `otp_codes`, and `removal_items`.
  - `README.md`: Build status differs slightly from `AGENTS.md` (lists scanner on Day 4); update on Day 6.
  - `frontend/src/pages/Scan.jsx`: Listed as Day 4 placeholder, but scanner is optional in `AGENTS.md` (only if time remains).
  - `backend/db/connection.py`: Contains leftover debug `print()` calls on lines 7–8.
  - `backend/.env.example`: Contains a non-placeholder password and `DB_USER=root` instead of safe placeholders matching `config.py` / `README.md`.
- No `.git` repository is currently initialized in `privacyshield/`.

## Timeline & Milestones
7-day build plan aligned to `AGENTS.md`:
- **Day 1 (Done):** Skeleton, schema, Faker seed, `/api/breaches` and `/breaches` page.
- **Day 2:** Password check with HIBP + public landing page + live/demo labels.
- **Day 3:** Email OTP login and XposedOrNot email check.
- **Day 4:** Phone range lookup and client-side search links.
- **Day 5:** Removal tracking dashboard (`/requests`).
- **Day 6:** Risk score, explainer page (`/about`), tests, rate limiting, `README.md` update.
- **Day 7:** Project report, PPT slides, demo script, viva preparation.
