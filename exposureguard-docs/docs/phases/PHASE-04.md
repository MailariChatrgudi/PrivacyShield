# Phase 4 – Identifiers, OTP, email breach scan

**Goal**: Users add/verify identifiers securely; email scan works with real API + cache.

## Build (server)
1. `utils/normalize.js` (Indian phone -> `+91XXXXXXXXXX`, email lower-case), `utils/hash.js` (HMAC-SHA256 with `HASH_PEPPER`), `utils/crypto.js` (AES-256-GCM, `ENC_KEY`), `utils/mask.js` (`+91 XXXXX XX123`, `a***@domain.com`).
2. `identifier.repo/service/controller/routes`: add, list (masked only), delete. Email identifiers are auto-verified (documented limitation). Phone starts unverified.
3. `otp.service`: 6-digit code, store hash, 5 min TTL, max 5 attempts, resend limit; dev mode returns `devOtp` and logs to console; production mode would call an SMS gateway (stub, not built).
4. `breach.service`: check `breach_cache` (fresh within `XON_CACHE_HOURS`) else call XposedOrNot once (timeout 8 s, throttle 1 req/s), store raw JSON, handle found / not found / 429 / timeout. **First save one real response to `docs/samples/xon-sample.json` and write the parser from it.** Create breach `sources` lazily; create findings per breach (`removable` = source has contact email).
5. `scan.service` (email branch only for now), `POST /scans`, `GET /scans/:id`, `GET /scans`.
## Build (client)
Identifiers page (add phone/email, OTP modal with 6 boxes, masked list), Scan page for an email (loading skeleton, results list, empty state, rate-limit message).

## Verification script checks
- Unit-style checks of normalize/mask/hash/crypto (round-trip encrypt/decrypt, tamper detection, deterministic hash, different pepper -> different hash).
- Adding phone `9000000001` returns masked value only; DB row has hash + ciphertext, **not** the plain number (query the DB and assert).
- Duplicate identifier -> 409. Invalid phone -> 400.
- OTP: wrong code -> `OTP_INVALID`; expired (manipulate `expires_at`) -> `OTP_EXPIRED`; correct -> verified; 6th wrong attempt blocked.
- Scanning an unverified phone -> `NOT_VERIFIED`.
- Email scan twice within TTL: second call makes **no** upstream request (assert via cache row `fetched_at` unchanged / a counter).
- Simulated 429 from upstream (inject via env flag or stubbed base URL) -> API returns `RATE_LIMITED`, no crash.
- Scan without consent -> `CONSENT_REQUIRED`.
- Live API check is **optional** and marked `SKIPPED` if offline or limit reached; never fail the phase because the public API is down, but record it.

## Acceptance checklist
- [ ] No raw phone/email in any API response, log line or DB column except the ciphertext
- [ ] Email scan works with a real email in the browser (at most 2-3 live calls during development)
- [ ] Cache proven (second scan instant)
- [ ] Parser matches the saved real sample
- [ ] `npm run verify:phase4` (+ regression) all PASS

## Student task
Write `mask.js` handling for `a@b.com` (very short local part) and add unit checks.

## Viva prep
Hash vs encryption vs masking - when each? What is HMAC and a pepper? How do you avoid hitting the API rate limit? Why is email auto-verified and what is the risk?
