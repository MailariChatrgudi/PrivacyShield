# 02 – Project Details

## Working names
- App name constant: `APP_NAME = "ExposureGuard"` (single place in `client/src/lib/config.js` and server `config/env.js`) so the team can rename easily.

## Team and academic
- Course: VTU 5th semester mini project. Team of 4: 1 developer + 3 documentation members.
- Placeholders (never invent): `[TEAM NAMES]`, `[USNs]`, `[GUIDE]`, `[COLLEGE]`, `[YEAR]`.
- No official template yet. Standard VTU structure is used until one is provided.
- Deadline: first week of December (confirm exact date with the guide).

## Developer environment
- Windows 11, PowerShell, VS Code-compatible IDE (Antigravity), Node.js 20 or 22 LTS, MySQL 8, Git.
- Ports: client 5173, server 5000, mock-sources 5001, MySQL 3306.
- Repo layout (monorepo, three apps + docs):

```
exposureguard/
|- AGENTS.md  STARTUP_PROMPT.md  package.json (root scripts)
|- .agents/ (rules, skills)
|- docs/ (this folder, phases/)
|- client/        React + Vite + Tailwind
|- server/        Express API
|- mock-sources/  Express app that imitates listing websites
```

## Root npm scripts (to be created in Phase 0)
`npm run dev` (runs all three with `concurrently`), `npm run db:migrate`, `npm run db:seed`, `npm run verify:phase0` ... `verify:phase9` (forward to `server`).

## Environment variables (`server/.env`, with `.env.example` committed)
```
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=exposureguard
JWT_SECRET=change_me_long_random
JWT_EXPIRES_IN=8h
HASH_PEPPER=change_me_long_random
ENC_KEY=64_hex_chars_for_32_bytes
MOCK_SOURCES_URL=http://localhost:5001
XON_BASE_URL=https://api.xposedornot.com/v1
XON_CACHE_HOURS=24
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM="ExposureGuard <no-reply@exposureguard.test>"
CONSENT_VERSION=1.0
OTP_TTL_MINUTES=5
ADMIN_SEED_PASSWORD=choose_a_dev_password
```
SMTP values are filled automatically from an Ethereal test account in dev (Phase 6) – no real emails are sent.

## Decisions already made (do not reopen without asking)
1. No ORM; raw SQL via `mysql2`. Reason: student learns SQL and can explain queries in viva.
2. JWT in `Authorization: Bearer` header, stored in `localStorage` (trade-off: XSS exposure; noted in report).
3. Phone scan runs on **mock-sources** only.
4. Email breach check uses the **real** XposedOrNot API with a DB cache.
5. OTP is simulated: in development the API returns `devOtp` and prints it to the server console.
6. Removal = email request + manual admin status update.
7. Breach findings are **Not removable** unless the admin has stored a contact email for that breach/organisation.
