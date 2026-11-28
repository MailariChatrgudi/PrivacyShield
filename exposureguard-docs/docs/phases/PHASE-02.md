# Phase 2 – Auth, roles, consent

**Goal**: Users can register/login; protected routes; admin role; consent stored and enforced.

## Build (server)
`utils/crypto.js` is NOT needed yet. Add `auth.service` (bcrypt cost 10-12, JWT sign/verify), `user.repo`, `consent.repo`, `consent.service` (reads `CONSENT_VERSION`, statement text from a constant file), controllers, routes, middleware `auth`, `requireRole`, `requireConsent`, `validate`, `rateLimit` (login: 10/15 min per IP).
Endpoints: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /consent/current`, `POST /consent`.
## Build (client)
Pages: Register, Login, Consent (full-screen, clear text, checkbox + button), `AuthContext`, `ProtectedRoute`, `AdminRoute`, logout, token in localStorage via `lib/auth.js`. Forms show field-level errors from the API.

## Verification script checks
- Register ok -> 201; duplicate email -> 409 `CONFLICT`; weak password -> 400 `VALIDATION_ERROR`.
- Login wrong password -> 401; correct -> token.
- `/auth/me` without token -> 401; with token -> user without `password_hash`.
- Admin-only test route returns 403 for user, 200 for admin (seeded admin).
- `GET /consent/current` shows `accepted:false`; after `POST /consent` -> `true`; row has version + timestamp.
- A route guarded by `requireConsent` (temporary test route or `POST /identifiers` stub) returns 403 `CONSENT_REQUIRED` before consent and passes after.
- Password hash in DB is not equal to the password and starts with `$2`.
- Rate limit: 11th rapid bad login returns 429.

## Acceptance checklist
- [ ] Register -> login -> consent -> dashboard placeholder works in the browser
- [ ] Refresh keeps the user logged in; logout clears token
- [ ] Visiting `/admin/*` as user shows forbidden state
- [ ] No password or hash in any API response
- [ ] `npm run verify:phase2` (+ regression) all PASS

## Student task
Add `POST /auth/change-password` (current + new password) with validation and a verify check.

## Viva prep
How does JWT work? Why bcrypt not SHA-256 for passwords? What are the risks of localStorage tokens? What does `requireConsent` protect?
