# Phase 4 Report – Identifiers, OTP, email breach scan

## 1. What was built
Phase 4 delivers end-to-end monitored identifier storage, simulated phone OTP verification, and email breach scanning backed by the XposedOrNot API shape and a MySQL TTL cache. On the server, `normalize.js`, `hash.js` (HMAC-SHA256 with `HASH_PEPPER`), `crypto.js` (AES-256-GCM with `ENC_KEY`), and `mask.js` ensure raw phone numbers and emails are never stored in plaintext or leaked in API responses/logs. Phone identifiers start unverified and are verified using 6-digit hashed OTPs (`otp.service.js`: 5-minute TTL, max 5 failed attempts, `devOtp` in development). Email identifiers are auto-verified (MVP limitation documented in code) so users can immediately scan them via `breach.service.js`, whose parser was built against a real saved XposedOrNot response (`docs/samples/xon-sample.json`) and checks `breach_cache` within `XON_CACHE_HOURS` before calling upstream (throttled at 1 req/s, handling 404, 429 `RATE_LIMITED`, and timeout/5xx `UPSTREAM_ERROR`). On the client, `Identifiers.jsx`, `OtpModal.jsx` (6-box input), and `Scan.jsx` (`/app/scans/:id`) provide loading skeletons, masked lists, and breach findings.

## 2. Files created/changed
- `exposureguard-docs/docs/samples/xon-sample.json` – Saved real XposedOrNot v1 response (`test@example.com`, 215 breach names in nested array `breaches: [[...]]`).
- `server/src/utils/normalize.js`, `hash.js`, `crypto.js`, `mask.js` – Identifier normalisation (`+91XXXXXXXXXX` / lowercase), HMAC-SHA256 fingerprinting, AES-256-GCM encryption/decryption, and masking.
- `server/src/repositories/identifier.repo.js`, `otp.repo.js`, `source.repo.js`, `breachCache.repo.js`, `scan.repo.js`, `finding.repo.js` – Parameterised SQL queries for identifiers, OTP codes, lazy breach sources, TTL cache, scans, and findings.
- `server/src/services/identifier.service.js` & `otp.service.js` – Add/list/delete masked identifiers (auto-verifying email for MVP) and simulated 6-digit OTP send/verify.
- `server/src/services/breach.service.js` & `scan.service.js` – XposedOrNot parser, `breach_cache` lookup, 1 req/s throttle, and email scan orchestration.
- `server/src/middleware/rateLimit.js` – Added `otpLimiter` and `scanLimiter`.
- `server/src/controllers/identifier.controller.js`, `scan.controller.js` & `routes/identifier.routes.js`, `scan.routes.js`, `index.js` – Full `/identifiers` and `/scans` API endpoints.
- `server/scripts/verify/phase2.mjs` – Updated Check 8 so `POST /identifiers` with `{}` verifies consent passes into validation (`400`) rather than expecting the Phase 2 stub (`200`).
- `server/scripts/verify/phase4.mjs` – Automated Phase 4 checks (security utils, DB ciphertext check, OTP errors/lockout, stubbed XposedOrNot + cache hit + 404/429/502) + Phase 3/2/1/0 regression.
- `client/src/components/ui/Badge.jsx`, `Modal.jsx`, `OtpModal.jsx` – Accessible icon+label pills and 6-box OTP modal.
- `client/src/pages/app/Identifiers.jsx`, `Scan.jsx` & `client/src/App.jsx` – Masked identifiers UI, scan launch, and `/app/scans/:id` results view.

## 3. Key concepts
- **Hash vs Encryption vs Masking**:
  - **Hash (`HMAC-SHA256`)** is a secret one-way fingerprint used for duplicate checks and cache lookup.
  - **Encryption (`AES-256-GCM`)** is a locked box with a tamper-evident seal (`iv:tag:ciphertext`) so the server can briefly unlock the raw email/phone in memory when scanning.
  - **Masking (`+91 XXXXX XX001`, `a***@domain.com`)** hides sensitive characters whenever displaying data to the user.
- **Pepper (`HASH_PEPPER`)**: A server-side secret mixed into HMAC so even if someone steals the database, they cannot precompute hashes for all 10-digit Indian phone numbers.
- **TTL Cache (`breach_cache`)**: Remembering an email's breach response for `XON_CACHE_HOURS` (24h) avoids hitting XposedOrNot's rate limit (~25/hr, ~100/day) and makes repeat scans instant.
- **Email auto-verification (MVP limitation)**: Emails are marked `is_verified = 1` on creation without clicking a confirmation link so breach scans can be tested directly; this shortcut is explicitly commented in `identifier.service.js` and documented for viva.

## 4. How data flows
1. User adds an email (`POST /api/v1/identifiers`) -> `normalizeEmail` -> `hmacHash` + `encrypt` + `maskEmail` -> stored in `monitored_identifiers` (`is_verified = 1` MVP).
2. User clicks **Scan email** (`POST /api/v1/scans`) -> `auth` -> `requireConsent` -> `scanLimiter` -> `scan.service` checks `is_verified` -> `breach.service` checks `breach_cache` by `email_hash`.
3. On cache miss, `breach.service` decrypts the email in memory, queries `{XON_BASE_URL}/check-email/{email}`, caches `{ status, breaches }`, creates lazy `breach` rows in `sources`, and inserts masked `findings`.
4. Client navigates to `/app/scans/:id` (`GET /api/v1/scans/:id`) and renders masked findings with `Not removable` / `Removable` badges.

## 5. Verification evidence
Client build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 1677 modules transformed.
✓ built in 8.68s
```

`npm run verify:phase4` (using local stubbed XposedOrNot server on `:5097` and ephemeral server on `:5098`):
```
━━━ ExposureGuard – Phase 4 Verification ━━━

  ✅ PASS  Security utils + xon-sample parser (215 breaches) verified
  ✅ PASS  Consent gate enforced (403 CONSENT_REQUIRED) on identifiers and scans
  ✅ PASS  Phone stored hashed+encrypted; API returns masked only; duplicate (409) & invalid (400) rejected
  ✅ PASS  Scanning unverified phone blocked with 403 NOT_VERIFIED
  ✅ PASS  OTP flow verified (invalid, expired, 6th-attempt lockout, and success)
  ✅ PASS  Email scan, TTL cache (1 upstream hit for 2 scans), 404, 429 RATE_LIMITED, and 502 UPSTREAM_ERROR verified
  ⏭️  SKIP  Live XposedOrNot API check (skipped in automated suite to preserve rate limit; stubbed upstream tested)

━━━ Running Phase 3 (+ Phase 2 + Phase 1 + Phase 0) Regression Checks ━━━
  ... (8/8 Phase 3, 10/10 Phase 2, 9/9 Phase 1, 6/6 Phase 0 passed)
  ✅ PASS  Phase 3 + 2 + 1 + 0 regression suite passed

━━━ Phase 4 Results: 7 passed, 0 failed ━━━
```

Note: `xon-sample.json` was captured via 1 live call to `https://api.xposedornot.com/v1/check-email/test@example.com`. Automated tests use a local stubbed server so XposedOrNot quota is preserved; browser testing should verify the UI flow with at most 1–2 real/test email scans.

## 6. Student task
Update `maskEmail` in `server/src/utils/mask.js` to handle very short local parts such as `"a@b.com"` (where `local.length === 1` — currently `a***@b.com` still reveals the single character; mask it safely as `"*@b.com"` instead) and add unit assertions for `"a@b.com"` and `"ab@b.com"` in `server/scripts/verify/phase4.mjs`.

## 7. Viva questions
1. **When do we use hashing, encryption, and masking?**
   *Model answer:* Hashing (`HMAC-SHA256`) for deterministic matching/uniqueness and cache keys without storing plaintext; encryption (`AES-256-GCM`) when the server genuinely needs to recover the raw phone/email later in memory (to scan mock sites or send erasure emails); masking (`+91 XXXXX XX001`) whenever returning or displaying identifiers to the user.
2. **What is HMAC, and why do we add `HASH_PEPPER`?**
   *Model answer:* HMAC (Hash-based Message Authentication Code) combines a cryptographic hash (SHA-256) with a secret key (`HASH_PEPPER`). Because Indian mobile numbers only have ~4 billion combinations (`[6-9]\d{9}`), a plain SHA-256 hash could be brute-forced quickly; the secret pepper prevents offline guessing even if the DB leaks.
3. **Why does AES-256-GCM use a random IV and an authentication tag?**
   *Model answer:* A random 12-byte IV guarantees that encrypting the same phone number twice produces completely different ciphertexts. The GCM authentication tag detects any bit-flipping or tampering with the stored ciphertext before decrypting.
4. **How do we avoid hitting XposedOrNot's free API rate limit?**
   *Model answer:* Three layers: caching responses in `breach_cache` by `email_hash` for `XON_CACHE_HOURS` (24h), throttling outgoing calls to at most 1 request per second, and catching HTTP 429 cleanly to return `RATE_LIMITED` to the UI.
5. **Why is email auto-verified in our MVP, and what is the security risk?**
   *Model answer:* Auto-verifying skips sending email confirmation tokens so breach scanning works out of the box in the academic demo. The risk is that a user could add and check someone else's email address without proving ownership; in production, email verification via a signed link or OTP would be mandatory.

## 8. For the report team
- **Figures to draw:** Data Protection Flow (Raw Input -> Normalise -> HMAC Hash + AES-GCM Encrypt + Mask) & Email Breach Scan Sequence Diagram (with `breach_cache` hit vs miss).
- **Screenshots to take:**
  - `docs/screenshots/phase4-identifiers.png` – Identifiers page showing masked phone/email and OTP modal with 6 digit boxes.
  - `docs/screenshots/phase4-scan-results.png` – `/app/scans/:id` showing breach findings with `Not removable` badges.
  - `docs/screenshots/phase4-verify.png` – PowerShell showing `npm run verify:phase4` passing 7/7 checks.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-04-01 | `encrypt("+919000000001")` -> `decrypt()` -> tamper | Round-trip matches; tampered tag/ct throws | Pass |
| TC-04-02 | `POST /identifiers` (`9000000001`), then duplicate | 201 masked (`+91 XXXXX XX001`), DB encrypted, then 409 | Pass |
| TC-04-03 | `POST /scans` on unverified phone | 403 `NOT_VERIFIED` | Pass |
| TC-04-04 | OTP wrong -> expired -> 6th attempt -> valid `devOtp` | `OTP_INVALID` -> `OTP_EXPIRED` -> `429` -> `verified:true` | Pass |
| TC-04-05 | Two email scans within `XON_CACHE_HOURS` (stubbed) | 1st hits upstream (`fromCache:false`); 2nd uses cache (`fromCache:true`) | Pass (1 upstream hit) |
| TC-04-06 | Upstream returns `429` / `500` | API returns `429 RATE_LIMITED` / `502 UPSTREAM_ERROR` | Pass |
