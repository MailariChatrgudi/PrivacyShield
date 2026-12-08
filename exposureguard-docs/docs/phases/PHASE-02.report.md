# Phase 2 Report – Auth, roles, consent

## 1. What was built
Phase 2 implements full authentication, role-based access control, rate limiting, and explicit privacy consent across both the Express API and the React client. On the server, users can register (`POST /api/v1/auth/register`), log in (`POST /api/v1/auth/login` protected by a 10-attempts/15-min rate limiter), and fetch their profile (`GET /api/v1/auth/me`). Passwords are hashed with `bcrypt` (cost 10) and never returned in responses; sessions use signed JWTs verified by the `auth` middleware. Role checks (`requireRole('admin')`) and consent checks (`requireConsent`) enforce permissions server-side, returning `403 FORBIDDEN` or `403 CONSENT_REQUIRED`. On the client, `AuthContext` restores sessions on refresh, `ProtectedRoute` and `AdminRoute` guard app and admin pages (showing a 403 Forbidden screen to non-admins), and styled `Register`, `Login`, and `Consent` screens display client and API field-level validation errors.

## 2. Files created/changed
- `server/src/repositories/user.repo.js` – Parameterised SQL queries for `users` (`findByEmailWithPassword`, `findById`, `create`).
- `server/src/repositories/consent.repo.js` – Parameterised SQL queries for `consents` (`findByUserAndVersion`, `create`).
- `server/src/config/consent.js` – Holds the plain-English `CONSENT_STATEMENT` constant stored with consent records.
- `server/src/services/auth.service.js` – Registration, login, bcrypt hashing/comparison, JWT signing, and safe profile projection.
- `server/src/services/consent.service.js` – Reads `CONSENT_VERSION`, checks consent status, and records user acceptance.
- `server/src/middleware/auth.js` – Verifies `Authorization: Bearer <jwt>` and sets `req.user = { id, role }`.
- `server/src/middleware/requireRole.js` – Enforces role access (`403 FORBIDDEN` when role does not match).
- `server/src/middleware/requireConsent.js` – Blocks routes with `403 CONSENT_REQUIRED` until current consent is accepted.
- `server/src/middleware/validate.js` – Converts `express-validator` failures into `400 VALIDATION_ERROR` with `details`.
- `server/src/middleware/rateLimit.js` – `loginLimiter` capping login requests at 10 per 15 minutes per `(IP + email)` (`429 RATE_LIMITED`).
- `server/src/controllers/auth.controller.js` & `consent.controller.js` – Request/response handlers wrapped with `asyncHandler`.
- `server/src/routes/auth.routes.js`, `consent.routes.js`, `index.js` – Route definitions, validation chains, admin ping route, and Phase 2 `POST /identifiers` consent stub.
- `server/scripts/verify/phase2.mjs` – Automated Phase 2 verification script (9 Phase 2 checks + Phase 1/0 regression).
- `client/src/context/AuthContext.jsx` – Global auth/consent state with refresh-safe `GET /auth/me` hydration.
- `client/src/routes/ProtectedRoute.jsx` & `AdminRoute.jsx` – Route guards for login/consent redirects and admin 403 UI.
- `client/src/components/ui/Button.jsx`, `Input.jsx`, `Card.jsx` – Token-styled, accessible UI primitives.
- `client/src/components/layout/AppLayout.jsx` & `AppShell.jsx` – Authenticated sidebar workspace and updated public CTA.
- `client/src/pages/app/Register.jsx`, `Login.jsx`, `Consent.jsx`, `Dashboard.jsx`, `Identifiers.jsx`, `Requests.jsx`, `History.jsx`, and `client/src/pages/admin/*.jsx` – Auth/consent UI and guarded workspace shells.
- `client/src/App.jsx` – Wraps routes in `AuthProvider` and applies `ProtectedRoute` / `AdminRoute`.

## 3. Key concepts
- **JWT (`Bearer` token)**: Like a stamped wristband at an event — you show your ID once at `/auth/login`, receive a signed token, and show that wristband on later requests so the server knows your `id` and `role`.
- **`bcrypt` (with salt & cost factor 10)**: Unlike fast hashes (SHA-256) designed for speed, `bcrypt` intentionally takes noticeable CPU time and adds a random salt per password, making brute-force guessing impractical even if the database leaks.
- **Layered Middleware (`auth` → `requireRole` / `requireConsent` → `validate`)**: Like airport security checkpoints — each middleware checks one rule in order before the request reaches the controller.
- **`localStorage` JWT trade-off**: Storing the token in `localStorage` survives page refreshes easily, though any XSS script on the page could read it. React's default JSX escaping reduces XSS risk, and adding a strict Content Security Policy (CSP) on the frontend origin is future work (`helmet` only applies to API responses).
- **Consent Gate (`requireConsent`)**: Enforced on the server (not only hidden in the UI), guaranteeing no scan or identifier endpoint can run without a database consent row for the active `CONSENT_VERSION`.

## 4. How data flows
1. User submits **Register** (`POST /api/v1/auth/register`) -> `validate` checks name/email/password -> `auth.service` hashes password (`bcrypt`) -> `user.repo` inserts user -> JWT returned and stored in `localStorage`.
2. Client redirects to `/app/consent` -> `GET /api/v1/consent/current` loads statement -> User ticks box & submits `POST /api/v1/consent` -> `consent.repo` stores `(user_id, consent_version, statement_text, agreed_at)`.
3. User navigates to `/app` -> `ProtectedRoute` confirms `user` and `hasConsent === true` -> renders `Dashboard` inside `AppLayout`.

## 5. Verification evidence
`npm run build --prefix client`:
```
vite v6.4.6 building for production...
✓ 1673 modules transformed.
dist/assets/index-D0WofvnQ.js   272.90 kB │ gzip: 88.91 kB
✓ built in 3.53s
```

`npm run verify:phase2`:
```
━━━ ExposureGuard – Phase 2 Verification ━━━

  ✅ PASS  Weak password returns 400 VALIDATION_ERROR with details
  ✅ PASS  Register valid user returns 201 + token without password_hash
  ✅ PASS  Duplicate email returns 409 CONFLICT
  ✅ PASS  DB password_hash is a bcrypt hash starting with $2
  ✅ PASS  Login rejects wrong password (401) and issues JWT on valid login (200)
  ✅ PASS  GET /auth/me enforces auth (401) and returns safe user profile (200)
  ✅ PASS  Admin route returns 403 for regular user and 200 for admin
  ✅ PASS  Consent lifecycle works and requireConsent blocks (403) before consent and allows (200) after
  ✅ PASS  Login rate limiter enforced (429 RATE_LIMITED)

━━━ Running Phase 1 (+ Phase 0) Regression Checks ━━━
  ... (9/9 Phase 1 checks + 6/6 Phase 0 checks passed)
  ✅ PASS  Phase 1 + Phase 0 regression suite passed

━━━ Phase 2 Results: 10 passed, 0 failed ━━━
```

Note: Browser UI flows (Register -> Consent -> Dashboard, refresh persistence, `/admin/*` forbidden state) should be verified manually in Chrome/Edge at `http://localhost:5173`. `loginLimiter` is keyed by `IP + email` and Check 9 uses a throwaway email, so `npm run verify:phase2` can be run repeatedly without locking out real users.

## 6. Student task
Implement `POST /api/v1/auth/change-password` (for an already logged-in user) in `auth.routes.js`, `auth.controller.js`, `auth.service.js`, and `user.repo.js`:
- Require `auth` middleware.
- Validate `currentPassword` (non-empty) and `newPassword` (min 8 chars) using `express-validator` + `validate`.
- Verify `currentPassword` matches the user's stored `password_hash` (throw `401 UNAUTHENTICATED` if wrong), hash `newPassword` with `bcrypt`, update the `users` table, and return `success(res, { changed: true })`.
- Add a check to `server/scripts/verify/phase2.mjs` verifying wrong current password returns `401` and valid change-password updates the login password.

## 7. Viva questions
1. **How does a JWT work, and what are its three parts?**
   *Model answer:* A JSON Web Token has three Base64URL-encoded parts separated by dots (`header.payload.signature`). The server signs `header + payload` using `JWT_SECRET` (HMAC-SHA256); on later requests, `jwt.verify()` checks the signature to prove the `sub` (user ID) and `role` were not tampered with.
2. **Why do we use `bcrypt` instead of SHA-256 for passwords?**
   *Model answer:* SHA-256 is designed to be extremely fast, allowing attackers with GPUs to test billions of guesses per second. `bcrypt` is intentionally slow (configurable cost factor 10–12) and embeds a unique random salt per password, blocking rainbow-table and brute-force attacks.
3. **What is the security trade-off of storing JWTs in `localStorage`?**
   *Model answer:* `localStorage` is easy for a React SPA to read and persists across refreshes, but if an attacker injects JavaScript (XSS), that script can read the token. Using `HttpOnly` cookies prevents JS access (requiring CSRF protection instead). React's automatic JSX escaping reduces XSS risk, while enforcing a strict Content Security Policy (CSP) on the frontend host is future work (`helmet` headers apply only to API responses).
4. **What does `requireConsent` protect, and why isn't a frontend checkbox enough?**
   *Model answer:* `requireConsent` protects scanning and identifier routes on the server (`403 CONSENT_REQUIRED`). Frontend checks can be bypassed with `curl` or Postman, so enforcing consent in server middleware guarantees the rule cannot be skipped.
5. **Why does `POST /auth/login` return the same generic `"Invalid email or password."` error for both unknown emails and wrong passwords?**
   *Model answer:* Returning different messages (e.g. "Email not found" vs "Wrong password") lets an attacker enumerate which emails are registered on the platform.

## 8. For the report team
- **Figures to draw:** Authentication & Consent Middleware Sequence Diagram (`Client -> express-validator -> rateLimit -> auth -> requireConsent -> Controller -> MySQL`).
- **Screenshots to take:**
  - `docs/screenshots/phase2-register.png` – Register screen showing dark theme and field validation.
  - `docs/screenshots/phase2-consent.png` – Full-screen consent statement with checkbox and button.
  - `docs/screenshots/phase2-dashboard.png` – Authenticated Dashboard shell after consent.
  - `docs/screenshots/phase2-admin-403.png` – Visiting `/admin/sources` as a regular user showing the `403 FORBIDDEN` card.
  - `docs/screenshots/phase2-verify.png` – PowerShell showing `npm run verify:phase2` passing 10/10.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-02-01 | `POST /auth/register` with password `"123"` | HTTP 400 `VALIDATION_ERROR` + `details` | Pass (400) |
| TC-02-02 | `POST /auth/register` valid user, then repeat same email | HTTP 201 + token, then HTTP 409 `CONFLICT` | Pass (201, then 409) |
| TC-02-03 | `POST /auth/login` wrong password, then right password | HTTP 401, then HTTP 200 + token | Pass (401, then 200) |
| TC-02-04 | `GET /auth/me` without token, then with token | HTTP 401, then HTTP 200 (no `password_hash`) | Pass (401, then 200) |
| TC-02-05 | `GET /admin/ping` as user, then as seeded admin | HTTP 403 `FORBIDDEN`, then HTTP 200 | Pass (403, then 200) |
| TC-02-06 | `POST /identifiers` before consent -> `POST /consent` -> retry | HTTP 403 `CONSENT_REQUIRED`, then HTTP 200 | Pass (403, then 200) |
| TC-02-07 | 11 rapid bad `POST /auth/login` attempts | HTTP 429 `RATE_LIMITED` | Pass (429) |
