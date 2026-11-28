# Phase 0 – Foundation

**Goal**: A running skeleton: three apps start together, health endpoint works, the client shows a styled shell using design tokens.

## Build
1. Root `package.json` with `concurrently`; scripts: `dev`, `db:migrate`, `db:seed`, `verify:phase0..9` (forward to server).
2. `server/`: `npm init`, install `express cors helmet dotenv mysql2 bcrypt jsonwebtoken express-validator express-rate-limit morgan axios cheerio nodemailer`. `src/app.js`, `src/server.js`, `config/env.js` (loads and validates env, exits with clear error if missing), `utils/response.js`, `utils/asyncHandler.js`, `middleware/error.js` (AppError), `GET /api/v1/health`.
3. `mock-sources/`: express + a `/health` only (full work in Phase 3).
4. `client/`: Vite React, Tailwind (v4 plugin), `styles/tokens.css` from `07-DESIGN.md`, fonts, `lib/config.js`, `lib/api.js`, router with placeholder pages, a simple `AppShell` (nav + footer) in the design language.
5. `.env.example`, `.gitignore` (node_modules, .env), `README.md` with Windows run steps.
6. `server/scripts/verify/phase0.mjs`.

## Verification script checks
- Server `/api/v1/health` returns 200 and envelope shape.
- Mock-sources `/health` returns 200.
- Client dev server responds on 5173 (HTTP 200).
- Unknown route returns 404 envelope with `NOT_FOUND`.
- Missing required env var makes the server exit with a readable message (checked by reading `env.js` behaviour in a child process).

## Acceptance checklist
- [ ] `npm run dev` from root starts all three apps without errors
- [ ] Health returns `{success:true,data:{status:"ok"}}` (DB flag may be false until Phase 1)
- [ ] Client page uses tokens (dark bg, Sora/Inter fonts) - screenshot
- [ ] `.env` not tracked; `.env.example` complete
- [ ] README tells a new Windows user exactly how to run
- [ ] `npm run verify:phase0` prints all PASS

## Student task
Add a `GET /api/v1/version` endpoint returning the app name and version from `package.json`, with your own verify check.

## Viva prep
What is Vite? What is CORS and why do we configure it? What does helmet do? Why a separate mock-sources app?
