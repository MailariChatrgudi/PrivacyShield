# Technology Stack

**Analysis Date:** 2026-11-27

## Languages
- **Backend:** Python 3.10+ (Flask REST API, database seeding, hashing utilities)
- **Frontend:** JavaScript (ES Modules, JSX) — explicitly JavaScript, not TypeScript (`AGENTS.md`)
- **Database:** SQL (MySQL 8 DDL in `backend/db/schema.sql`)

## Frameworks & Libraries

### Backend (`backend/requirements.txt`)
- `Flask>=3.0,<4` — HTTP JSON API server (`backend/app.py`)
- `PyMySQL>=1.1,<2` — Raw SQL database driver with `DictCursor` (no ORM) (`backend/db/connection.py`)
- `cryptography>=42` — Cryptographic primitives dependency
- `python-dotenv>=1.0,<2` — Loads environment variables from `backend/.env` (`backend/config.py`)
- `Faker>=25` — Generates deterministic synthetic breach records using `en_IN` locale (`backend/services/seed_data.py`)
- `pytest>=8` — Unit testing framework (`backend/pytest.ini`)
- *Planned (not yet installed):* `Flask-Limiter` (scheduled for Day 6 per `AGENTS.md`)

### Frontend (`frontend/package.json`)
- `react` (`^19.3.1`) & `react-dom` (`^19.3.1`) — UI rendering
- `react-router-dom` (`^7.18.7`) — Client-side routing (`BrowserRouter`, `Routes`, `NavLink`)
- `tailwindcss` (`^4.3.5`) & `@tailwindcss/vite` (`^4.3.5`) — Utility-first styling via CSS `@import "tailwindcss";`
- `vite` (`^8.4.0`) & `@vitejs/plugin-react` (`^6.3.0`) — Build tool and dev server

## Runtime & Platform
- **Backend API Server:** `python app.py` on port `5000`
- **Frontend Dev Server:** `npm run dev` (Vite) on port `5173`, proxying `/api` to `http://127.0.0.1:5000` (`frontend/vite.config.js`)
- **Hashing:** Server uses Python `hashlib` (`backend/services/hashing.py`); browser will use Web Crypto API (`crypto.subtle`) for client-side SHA-1/SHA-256 hashing (`AGENTS.md`)
- **Database Engine:** MySQL 8 (`InnoDB`, `utf8mb4` database charset, `ascii` charset for fixed-length hex hash columns)

## Configuration & Secrets
- `backend/config.py` loads `backend/.env` via `python-dotenv` and exposes `Config` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
- `backend/.gitignore` excludes `.env`, `.venv/`, `__pycache__/`, `.pytest_cache/`, `node_modules/`, `dist/`.
