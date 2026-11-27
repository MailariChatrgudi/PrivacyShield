# Coding Conventions & Project Rules

**Analysis Date:** 2026-11-27

## General Code Style (`AGENTS.md`)
- **Language constraints:** Python 3.10+ backend (Flask + raw PyMySQL, no ORM); plain JavaScript (no TypeScript) on the React 19 frontend.
- **Modularity:** Small functions with concise docstrings, type hints where straightforward (`backend/services/hashing.py`, `backend/services/seed_data.py`), and one clear responsibility per service file.
- **Comments:** Explain *why*, not *what* (e.g., `schema.sql` explaining `CHAR + ascii` for index size, `vite.config.js` explaining why proxy avoids CORS).
- **Dependencies:** Do not add new libraries without user approval (`AGENTS.md`).
- **Configuration:** All environment values and secrets flow strictly through `backend/config.py` and `.env`.
- **Testing requirement:** Every service function must have at least one `pytest` test (`AGENTS.md`).
- **Viva readiness:** Code must remain readable and explainable line-by-line (supported by `.agents/skills/explain-code/SKILL.md`).

## Normalisation & Hashing Contract
Defined in `backend/services/hashing.py` and mirrored in browser `crypto.subtle` code:
- **Email:** `email.strip().lower()` -> SHA-256 lowercase hex (`64` chars)
- **Phone:** digits only, last 10 digits (`re.sub(r"\D", "", phone)[-10:]`) -> SHA-256 lowercase hex (`64` chars)
- **Password:** raw string -> SHA-1 uppercase hex (`40` chars)

## Hard Privacy Rules (`AGENTS.md` & `.agents/skills/privacy-review/SKILL.md`)
1. Local index data must remain synthetic (Faker only); never download or store real leaked datasets.
2. Only free external APIs allowed (HIBP Pwned Passwords, XposedOrNot); no automated scraping.
3. Users check only their own details; email checks require a verified logged-in session email.
4. Never log, print, or store raw passwords, emails, phones, uploaded text/files, or outbound XposedOrNot URLs.
5. Passwords never leave the browser (5-char SHA-1 prefix only).
6. Never store listing URLs in the database (store site name only).
7. Removal requests are drafted client-side only; the app never sends removal emails (only login OTP emails).
8. Parameterized SQL queries only; validate prefix/API inputs (`400` on invalid input).

## Naming & UI Patterns
- Frontend components and pages use PascalCase `.jsx` files (`Breaches.jsx`, `ComingSoon.jsx`).
- Styling uses Tailwind CSS v4 utility classes directly in JSX.
- Backend API routes live under `/api/*` using Flask blueprint/route decorators and JSON responses.
