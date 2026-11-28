# Phase 0 Report – Foundation

## 1. What was built
Phase 0 sets up the working skeleton for ExposureGuard as a three-app monorepo: the React client (`:5173`), the Express API server (`:5000`), and the mock-sources Express app (`:5001`). A root `package.json` uses `concurrently` so all three start together with one `npm run dev` command. The server validates required environment variables at startup, configures security middleware (`helmet`, `cors`, `morgan`), exposes `GET /api/v1/health`, and returns a consistent JSON envelope for both success and `404 NOT_FOUND` responses. The React client is configured with Vite, Tailwind CSS v4 (`@theme` mapped from `tokens.css`), Google Fonts (`Sora`, `Inter`, `JetBrains Mono`), React Router, `AppShell`, and placeholder pages. Note: React installed at version **18.3.1** (recorded for Phase 8 when `@react-three/fiber` v8 will be added).

## 2. Files created/changed
- `package.json` – Root monorepo scripts (`dev`, `db:migrate`, `db:seed`, `verify:phase0..9`) using `concurrently`.
- `.gitignore` – Excludes `node_modules/`, `.env`, build artifacts, and logs from Git.
- `README.md` – Windows 11 PowerShell setup, run, and verification instructions.
- `server/package.json` – Server dependencies (`express`, `cors`, `helmet`, `dotenv`, `mysql2`, `bcrypt`, `jsonwebtoken`, `express-validator`, `express-rate-limit`, `morgan`, `axios`, `cheerio`, `nodemailer`) and scripts.
- `server/.env.example` – Template of all required and optional environment variables.
- `server/src/config/env.js` – Loads `.env` and exits immediately if required variables are missing.
- `server/src/utils/response.js` – `success()` and `error()` JSON envelope helpers.
- `server/src/utils/asyncHandler.js` – Wraps async route handlers so errors pass to Express `next()`.
- `server/src/middleware/error.js` – `AppError` class and central `errorHandler` middleware.
- `server/src/routes/index.js` – Mounts `GET /api/v1/health` (`db: false` until Phase 1) and 404 fallback.
- `server/src/app.js` – Configures `helmet`, `cors`, JSON parsing, `morgan`, `/api/v1` routes, and `errorHandler`.
- `server/src/server.js` – Starts the HTTP server on `PORT` and handles `SIGTERM`.
- `server/src/db/migrate.js` & `server/src/db/seed.js` – Placeholder scripts for Phase 1.
- `server/scripts/verify/phase0.mjs` – Automated Phase 0 verification script (6 checks).
- `server/scripts/verify/phase1.mjs` .. `phase9.mjs` – Placeholders for upcoming phases.
- `mock-sources/package.json` & `mock-sources/src/server.js` – Minimal Express app on `:5001` with `GET /health`.
- `client/package.json` & `client/vite.config.js` – Vite + React 18.3.1 + Tailwind v4 plugin + `/api` dev proxy.
- `client/index.html` – Root HTML shell.
- `client/src/styles/tokens.css` & `client/src/styles/index.css` – Design tokens (`#07080C`, `#7CF5C8`, etc.), `@theme`, Google Fonts, and `prefers-reduced-motion`.
- `client/src/lib/config.js`, `client/src/lib/api.js`, `client/src/lib/auth.js` – App constants, Axios envelope unwrapper, and `localStorage` auth helpers.
- `client/src/components/layout/AppShell.jsx` – Public navigation bar and footer.
- `client/src/App.jsx` & `client/src/main.jsx` – Client router and React root.
- `client/src/pages/public/*.jsx`, `client/src/pages/app/*.jsx`, `client/src/pages/admin/*.jsx` – Styled placeholder pages for all routes.

## 3. Key concepts
- **Monorepo (`concurrently`)**: Keeping client, server, and mock-sources in one repository and launching them together is like a restaurant kitchen where prep, cooking, and plating stations run side by side under one manager.
- **Environment validation (`env.js`)**: Checking `.env` at startup is like a pilot's pre-flight checklist — better to stop on the ground with a clear error than fail mid-flight.
- **Response envelope (`{ success, data, error }`)**: Every API reply arrives in the same box format, like standard shipping parcels with a clear "OK" or "Problem" label so the frontend always knows how to unpack it.
- **CORS & Helmet**: `helmet` locks the doors and windows with HTTP security headers; `cors` is the bouncer at the door who only lets requests from `http://localhost:5173` enter.
- **Vite dev proxy**: Forwarding `/api` from `:5173` to `:5000` is like an internal office intercom so the browser talks to one origin during development.

## 4. How data flows
1. Browser requests `http://localhost:5173` -> Vite serves `index.html` and loads `main.jsx` + `tokens.css`.
2. When the client calls `/api/v1/health` via `lib/api.js`, Vite proxies the request to Express on `:5000`.
3. Express runs `helmet` -> `cors` -> `express.json()` -> `morgan` -> `routes/index.js`.
4. `/health` calls `success(res, { status: 'ok', db: false })`, returning `{ "success": true, "data": { "status": "ok", "db": false } }`.
5. Unmatched `/api/v1/*` routes trigger `AppError('NOT_FOUND', ..., 404)` caught by `errorHandler`.

## 5. Verification evidence
Command: `npm run verify:phase0` (with server `:5000`, mock-sources `:5001`, and client `:5173` running):
```
━━━ ExposureGuard – Phase 0 Verification ━━━

NOTE: server (:5000), mock-sources (:5001) and client (:5173) must be running.

GET /api/v1/health 200 4.661 ms - 50
  ✅ PASS  Server /api/v1/health returns 200 with correct envelope
GET /api/v1/health 200 0.583 ms - 50
  ✅ PASS  Health response has db field (db=false)
  ✅ PASS  Mock-sources /health returns 200 with ok:true
  ✅ PASS  Client dev server responds on :5173 (HTTP 200)
GET /api/v1/this-route-does-not-exist 404 1.375 ms - 75
  ✅ PASS  Unknown API route returns 404 with NOT_FOUND code
  ✅ PASS  Server exits with code 1 and clear message when env vars are missing

━━━ Results: 6 passed, 0 failed ━━━
```
Client production build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 1606 modules transformed.
✓ built in 6.41s
```
Note: Browser visual inspection was not run by the agent; please open `http://localhost:5173` in Chrome/Edge to confirm dark theme, fonts, and layout, and save a screenshot.

## 6. Student task
Add a `GET /api/v1/version` endpoint in `server/src/routes/index.js` that reads `name` and `version` from `server/package.json` and returns them inside the standard `{ success: true, data: { name, version } }` envelope. Then add a check for `GET /api/v1/version` to `server/scripts/verify/phase0.mjs` and run `npm run verify:phase0` to confirm it passes.

## 7. Viva questions
1. **What is Vite and why use it instead of Create React App?**
   *Model answer:* Vite is a modern frontend build tool that serves native ES modules in development for instant startup and uses Rollup for optimised production bundles; CRA is deprecated and much slower.
2. **What is CORS and why do we configure it?**
   *Model answer:* Cross-Origin Resource Sharing is a browser security rule that blocks a webpage on one origin (`:5173`) from calling an API on another (`:5000`) unless the server explicitly permits it via `Access-Control-Allow-Origin`.
3. **What does `helmet` do?**
   *Model answer:* `helmet` sets security-related HTTP response headers (such as `X-Content-Type-Options`, `X-Frame-Options`, and `Content-Security-Policy`) to protect against common web attacks like clickjacking and MIME sniffing.
4. **Why is `mock-sources` a separate Express app instead of routes inside `server`?**
   *Model answer:* Separating it on port `5001` simulates external third-party websites over HTTP, letting us demonstrate real HTML fetching (`axios`) and scraping (`cheerio`) safely without touching real sites.
5. **Why do we separate `app.js` from `server.js` and validate `env.js` at startup?**
   *Model answer:* Separating `app.js` lets tests import the Express app without binding a real network port; validating `env.js` at startup catches missing configuration immediately with a clear message.

## 8. For the report team
- **Figures to draw:** System Architecture Diagram (3 processes: Client `:5173`, Server `:5000`, Mock-Sources `:5001`, plus MySQL `:3306` placeholder).
- **Screenshots to take:**
  - `docs/screenshots/phase0-home.png` – Browser view of `http://localhost:5173` showing dark background (`#07080C`), `Sora` headline, and `ExposureGuard` nav bar.
  - `docs/screenshots/phase0-verify.png` – PowerShell terminal showing `npm run verify:phase0` passing 6/6 checks.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-00-01 | `GET /api/v1/health` | HTTP 200, `{ success: true, data: { status: "ok", db: false } }` | Pass (200, `db=false`) |
| TC-00-02 | `GET http://localhost:5001/health` | HTTP 200, `{ ok: true }` | Pass (200, `ok: true`) |
| TC-00-03 | `GET http://localhost:5173` | HTTP 200, HTML shell served | Pass (200) |
| TC-00-04 | `GET /api/v1/this-route-does-not-exist` | HTTP 404, `{ success: false, error: { code: "NOT_FOUND" } }` | Pass (404, `NOT_FOUND`) |
| TC-00-05 | Run `env.js` with empty env | Exit code 1 with `Missing required` message | Pass (exit 1) |
