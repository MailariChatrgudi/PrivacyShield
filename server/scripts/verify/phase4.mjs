// server/scripts/verify/phase4.mjs
//
// Phase 4 verification script (+ Phase 3, 2, 1, 0 regression checks).
// Run with: npm run verify:phase4 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001, for regression)
//   4. Client       – npm run dev --prefix client       (:5173, for regression)
//
// Note: Email breach scan checks spawn a local stub XposedOrNot server (:5097)
// and an ephemeral server (:5098) with XON_BASE_URL pointing at the stub,
// so automated verification uses ZERO live XposedOrNot API quota.

import http from 'http';
import fs from 'fs/promises';
import { execFileSync, spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../src/config/env.js';
import { pool, query } from '../../src/config/db.js';
import { normalizePhone, normalizeEmail } from '../../src/utils/normalize.js';
import { hmacHash } from '../../src/utils/hash.js';
import { encrypt, decrypt } from '../../src/utils/crypto.js';
import { maskPhone, maskEmail } from '../../src/utils/mask.js';
import { parseBreachNames } from '../../src/services/breach.service.js';
import { preflight } from './_preflight.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_BASE = `http://localhost:${env.port}/api/v1`;

await preflight({
  checkDb: true,
  serverUrl: `http://localhost:${env.port}`,
  mockUrl: env.mockSourcesUrl,
});

let passed = 0;
let failed = 0;

function pass(label) {
  console.log(`  ✅ PASS  ${label}`);
  passed++;
}

function fail(label, reason) {
  console.error(`  ❌ FAIL  ${label}`);
  console.error(`          ${reason}`);
  failed++;
}

async function check(label, fn) {
  try {
    await fn();
  } catch (err) {
    const detail = err.cause
      ? `${err.message} (${err.cause.code || err.cause.message})`
      : err.message || String(err);
    fail(label, detail);
  }
}

console.log('\n━━━ ExposureGuard – Phase 4 Verification ━━━\n');

// ── Check 1: Unit checks for normalize / mask / hash / crypto / parser ────────
await check('Unit checks: normalize, mask, hmacHash, AES-GCM round-trip & tamper detection', async () => {
  if (normalizePhone('9000000001') !== '+919000000001') throw new Error('normalizePhone(10d) failed');
  if (normalizePhone('+91 90000-00001') !== '+919000000001') throw new Error('normalizePhone(+91) failed');
  if (normalizePhone('09000000001') !== '+919000000001') throw new Error('normalizePhone(0...) failed');

  let badPhoneThrew = false;
  try { normalizePhone('12345'); } catch { badPhoneThrew = true; }
  if (!badPhoneThrew) throw new Error('normalizePhone accepted invalid phone');

  if (normalizeEmail('  Aarav@Example.COM ') !== 'aarav@example.com') throw new Error('normalizeEmail failed');
  if (maskPhone('+919000000001') !== '+91 XXXXX XX001') throw new Error('maskPhone failed');
  if (maskEmail('aarav@gmail.com') !== 'a***@gmail.com') throw new Error('maskEmail failed');

  const h1 = hmacHash('+919000000001', 'pepperA');
  const h2 = hmacHash('+919000000001', 'pepperA');
  const h3 = hmacHash('+919000000001', 'pepperB');
  if (h1 !== h2 || h1.length !== 64) throw new Error('hmacHash not deterministic 64-hex');
  if (h1 === h3) throw new Error('Different pepper produced identical hash');

  const ct = encrypt('+919000000001');
  if (ct.split(':').length !== 3) throw new Error('Ciphertext not iv:tag:ct');
  if (decrypt(ct) !== '+919000000001') throw new Error('AES-GCM decrypt mismatch');

  // Tamper detection: flip a character in the ciphertext part
  const parts = ct.split(':');
  parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
  let tamperDetected = false;
  try { decrypt(parts.join(':')); } catch { tamperDetected = true; }
  if (!tamperDetected) throw new Error('AES-GCM failed to detect ciphertext tampering');

  // Parser check against saved real XposedOrNot sample
  const samplePath = path.resolve(__dirname, '../../../exposureguard-docs/docs/samples/xon-sample.json');
  const sample = JSON.parse(await fs.readFile(samplePath, 'utf8'));
  const breaches = parseBreachNames(sample);
  if (breaches.length < 100 || !breaches.includes('Zomato') || !breaches.includes('Canva')) {
    throw new Error(`Unexpected parsed sample breaches count=${breaches.length}`);
  }

  pass(`Security utils + xon-sample parser (${breaches.length} breaches) verified`);
});

const testEmail = `verify_p4_${Date.now()}@exposureguard.test`;
const testPassword = 'Password@123';
const foundScanEmail = `verify_p4_found_${Date.now()}@example.test`;
const emptyScanEmail = `verify_p4_empty_${Date.now()}@example.test`;
const rlScanEmail = `verify_p4_429_${Date.now()}@example.test`;
const errScanEmail = `verify_p4_500_${Date.now()}@example.test`;

const testHashes = [
  hmacHash(normalizeEmail(foundScanEmail)),
  hmacHash(normalizeEmail(emptyScanEmail)),
  hmacHash(normalizeEmail(rlScanEmail)),
  hmacHash(normalizeEmail(errScanEmail)),
];

let userToken = '';
let userId = null;
let phoneId = null;

try {
  // Register test user
  const regRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Phase4 User', email: testEmail, password: testPassword }),
  });
  const regBody = await regRes.json();
  userToken = regBody.data.token;
  userId = regBody.data.user.id;

  // ── Check 2: Consent gate on /identifiers & /scans ─────────────────────────
  await check('POST /identifiers and POST /scans blocked with 403 CONSENT_REQUIRED before consent', async () => {
    const r1 = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'phone', value: '9000000001' }),
    });
    const b1 = await r1.json();
    if (r1.status !== 403 || b1.error?.code !== 'CONSENT_REQUIRED') {
      throw new Error(`Expected 403 CONSENT_REQUIRED on /identifiers, got ${r1.status} ${b1.error?.code}`);
    }

    const r2 = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: 1 }),
    });
    const b2 = await r2.json();
    if (r2.status !== 403 || b2.error?.code !== 'CONSENT_REQUIRED') {
      throw new Error(`Expected 403 CONSENT_REQUIRED on /scans, got ${r2.status} ${b2.error?.code}`);
    }
    pass('Consent gate enforced (403 CONSENT_REQUIRED) on identifiers and scans');
  });

  // Accept consent
  await fetch(`${API_BASE}/consent`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: env.consentVersion }),
  });

  // ── Check 3: Add phone -> masked only, DB stores hash+ciphertext, duplicates/invalid rejected
  await check('Adding phone returns masked only; DB has hash+ciphertext; duplicate -> 409; invalid -> 400', async () => {
    const bad = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'phone', value: '12345' }),
    });
    if (bad.status !== 400) throw new Error(`Expected 400 for invalid phone, got ${bad.status}`);

    const addRes = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'phone', value: '9000000001' }),
    });
    if (addRes.status !== 201) throw new Error(`Expected 201, got ${addRes.status}`);
    const addText = await addRes.text();
    if (addText.includes('9000000001')) {
      throw new Error('Raw phone number leaked in POST /identifiers response!');
    }
    const addBody = JSON.parse(addText);
    if (addBody.data.maskedValue !== '+91 XXXXX XX001' || addBody.data.isVerified !== false) {
      throw new Error(`Unexpected response data: ${JSON.stringify(addBody.data)}`);
    }
    phoneId = addBody.data.id;

    // Inspect DB row directly
    const [dbRow] = await query('SELECT * FROM monitored_identifiers WHERE id = ?', [phoneId]);
    if (!dbRow) throw new Error('Identifier row missing in DB');
    const rowString = JSON.stringify(dbRow);
    if (rowString.includes('9000000001')) throw new Error('Plain phone found in DB row!');
    if (dbRow.value_hash.length !== 64 || decrypt(dbRow.value_encrypted) !== '+919000000001') {
      throw new Error('DB hash or ciphertext invalid');
    }

    // Duplicate check
    const dup = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'phone', value: '+91 90000 00001' }),
    });
    if (dup.status !== 409) throw new Error(`Expected 409 CONFLICT on duplicate phone, got ${dup.status}`);

    pass('Phone stored hashed+encrypted; API returns masked only; duplicate (409) & invalid (400) rejected');
  });

  // ── Check 4: Unverified phone scan blocked -> NOT_VERIFIED ──────────────────
  await check('Scanning unverified phone returns 403 NOT_VERIFIED', async () => {
    const res = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: phoneId }),
    });
    const body = await res.json();
    if (res.status !== 403 || body.error?.code !== 'NOT_VERIFIED') {
      throw new Error(`Expected 403 NOT_VERIFIED, got ${res.status} ${body.error?.code}`);
    }
    pass('Scanning unverified phone blocked with 403 NOT_VERIFIED');
  });

  // ── Check 5: OTP flow (wrong, expired, 6th attempt blocked, valid code) ───
  await check('OTP lifecycle: wrong -> OTP_INVALID, expired -> OTP_EXPIRED, 6th try blocked, valid -> verified', async () => {
    // 1. Send OTP -> get devOtp
    const s1 = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const s1Body = await s1.json();
    if (s1.status !== 200 || !/^\d{6}$/.test(s1Body.data?.devOtp || '')) {
      throw new Error(`Failed to get devOtp: ${JSON.stringify(s1Body)}`);
    }

    // 2. Wrong OTP
    const wrongCode = s1Body.data.devOtp === '000000' ? '111111' : '000000';
    const w1 = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: wrongCode }),
    });
    const w1Body = await w1.json();
    if (w1.status !== 400 || w1Body.error?.code !== 'OTP_INVALID') {
      throw new Error(`Expected 400 OTP_INVALID, got ${w1.status} ${w1Body.error?.code}`);
    }

    // 3. Expired OTP (force expires_at into the past)
    await query(
      'UPDATE otp_codes SET expires_at = DATE_SUB(NOW(), INTERVAL 10 MINUTE) WHERE identifier_id = ? AND used_at IS NULL',
      [phoneId]
    );
    const expRes = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: s1Body.data.devOtp }),
    });
    const expBody = await expRes.json();
    if (expRes.status !== 400 || expBody.error?.code !== 'OTP_EXPIRED') {
      throw new Error(`Expected 400 OTP_EXPIRED, got ${expRes.status} ${expBody.error?.code}`);
    }

    // 4. Send fresh OTP and verify 6th wrong attempt is blocked
    const s2 = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const s2Body = await s2.json();
    const badCode2 = s2Body.data.devOtp === '000000' ? '111111' : '000000';

    for (let attempt = 1; attempt <= 5; attempt++) {
      const r = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: badCode2 }),
      });
      if (r.status !== 400) throw new Error(`Expected 400 on attempt ${attempt}, got ${r.status}`);
    }
    const sixth = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: s2Body.data.devOtp }),
    });
    if (sixth.status !== 429) throw new Error(`Expected 429 on 6th attempt, got ${sixth.status}`);

    // 5. Send fresh OTP and verify with valid code
    const s3 = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const s3Body = await s3.json();
    const ok = await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: s3Body.data.devOtp }),
    });
    const okBody = await ok.json();
    if (ok.status !== 200 || okBody.data?.verified !== true) {
      throw new Error(`Expected verified:true, got ${ok.status} ${JSON.stringify(okBody)}`);
    }
    pass('OTP flow verified (invalid, expired, 6th-attempt lockout, and success)');
  });

  // ── Check 6: Email scan + DB cache + stubbed 429 & 502 (ZERO live XON calls)
  await check('Email scan parses breaches, caches within TTL (0 extra upstream calls), and handles 404/429/502', async () => {
    const samplePath = path.resolve(__dirname, '../../../exposureguard-docs/docs/samples/xon-sample.json');
    const sampleJson = await fs.readFile(samplePath, 'utf8');

    let stubMode = 'found';
    let upstreamHits = 0;
    let sawCustomUserAgent = false;

    // Start local stub XposedOrNot server on :5097
    const stubServer = http.createServer((req, res) => {
      upstreamHits++;
      if ((req.headers['user-agent'] || '').startsWith('ExposureGuard/')) {
        sawCustomUserAgent = true;
      }
      if (stubMode === '429') {
        res.writeHead(429, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ Error: 'Rate limit exceeded' }));
      }
      if (stubMode === '500') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ Error: 'Internal error' }));
      }
      if (stubMode === 'not_found') {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ Error: 'Not found' }));
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(sampleJson);
    });

    await new Promise((resolve) => stubServer.listen(5097, '127.0.0.1', resolve));

    // Start ephemeral ExposureGuard server on :5098 pointing XON_BASE_URL at :5097
    const serverEntry = path.resolve(__dirname, '../../src/server.js');
    const childServer = spawn(process.execPath, [serverEntry], {
      cwd: path.resolve(__dirname, '../..'),
      env: {
        ...process.env,
        PORT: '5098',
        NODE_ENV: 'test',
        XON_BASE_URL: 'http://127.0.0.1:5097',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const STUB_API = 'http://127.0.0.1:5098/api/v1';

    try {
      // Wait for ephemeral server to be ready
      for (let i = 0; i < 30; i++) {
        try {
          const h = await fetch(`${STUB_API}/health`);
          if (h.ok) break;
        } catch {
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      // Add auto-verified email identifier
      const addFound = await fetch(`${STUB_API}/identifiers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'email', value: foundScanEmail }),
      });
      const addFoundBody = await addFound.json();
      if (addFound.status !== 201 || addFoundBody.data?.isVerified !== true) {
        throw new Error(`Expected auto-verified email 201, got ${addFound.status}`);
      }
      const foundId = addFoundBody.data.id;

      // Scan #1 -> hits stubbed upstream once
      const scan1 = await fetch(`${STUB_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: foundId }),
      });
      const scan1Body = await scan1.json();
      if (scan1.status !== 201 || scan1Body.data?.fromCache !== false || scan1Body.data?.findingsCount < 100) {
        throw new Error(`Scan 1 unexpected: ${JSON.stringify(scan1Body)}`);
      }
      if (upstreamHits !== 1) throw new Error(`Expected 1 upstream hit on scan 1, got ${upstreamHits}`);

      // Verify GET /scans/:id returns masked findings only
      const detail = await fetch(`${STUB_API}/scans/${scan1Body.data.id}`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      const detailText = await detail.text();
      if (detailText.includes(foundScanEmail)) {
        throw new Error('Raw email leaked in GET /scans/:id response!');
      }
      const detailBody = JSON.parse(detailText);
      if (detailBody.data.findings.length !== scan1Body.data.findingsCount) {
        throw new Error('Findings count mismatch in GET /scans/:id');
      }

      const [cacheBefore] = await query(
        'SELECT fetched_at FROM breach_cache WHERE email_hash = ?',
        [hmacHash(normalizeEmail(foundScanEmail))]
      );

      // Scan #2 within TTL -> ZERO upstream requests + fetched_at unchanged
      const scan2 = await fetch(`${STUB_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: foundId }),
      });
      const scan2Body = await scan2.json();
      if (scan2.status !== 201 || scan2Body.data?.fromCache !== true) {
        throw new Error(`Expected cache hit on scan 2, got ${JSON.stringify(scan2Body)}`);
      }
      if (upstreamHits !== 1) {
        throw new Error(`Expected upstreamHits to stay 1 (cached), got ${upstreamHits}`);
      }
      const [cacheAfter] = await query(
        'SELECT fetched_at FROM breach_cache WHERE email_hash = ?',
        [hmacHash(normalizeEmail(foundScanEmail))]
      );
      if (new Date(cacheBefore.fetched_at).getTime() !== new Date(cacheAfter.fetched_at).getTime()) {
        throw new Error('Cache fetched_at changed on cache hit!');
      }

      // Not-found email check
      stubMode = 'not_found';
      const addEmpty = await fetch(`${STUB_API}/identifiers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'email', value: emptyScanEmail }),
      });
      const emptyId = (await addEmpty.json()).data.id;
      const scanEmpty = await fetch(`${STUB_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: emptyId }),
      });
      const scanEmptyBody = await scanEmpty.json();
      if (scanEmpty.status !== 201 || scanEmptyBody.data?.findingsCount !== 0) {
        throw new Error(`Expected 0 findings on 404 not_found, got ${JSON.stringify(scanEmptyBody)}`);
      }

      // Simulated 429 RATE_LIMITED check
      stubMode = '429';
      const add429 = await fetch(`${STUB_API}/identifiers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'email', value: rlScanEmail }),
      });
      const rlId = (await add429.json()).data.id;
      const scan429 = await fetch(`${STUB_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: rlId }),
      });
      const scan429Body = await scan429.json();
      if (scan429.status !== 429 || scan429Body.error?.code !== 'RATE_LIMITED') {
        throw new Error(`Expected 429 RATE_LIMITED, got ${scan429.status} ${scan429Body.error?.code}`);
      }

      // Simulated 500 -> 502 UPSTREAM_ERROR check
      stubMode = '500';
      const add500 = await fetch(`${STUB_API}/identifiers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'email', value: errScanEmail }),
      });
      const errId = (await add500.json()).data.id;
      const scan500 = await fetch(`${STUB_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: errId }),
      });
      const scan500Body = await scan500.json();
      if (scan500.status !== 502 || scan500Body.error?.code !== 'UPSTREAM_ERROR') {
        throw new Error(`Expected 502 UPSTREAM_ERROR, got ${scan500.status} ${scan500Body.error?.code}`);
      }
      if (!sawCustomUserAgent) {
        throw new Error('Expected custom ExposureGuard User-Agent header on XposedOrNot request');
      }

      pass('Email scan, TTL cache (1 upstream hit for 2 scans), 404, 429 RATE_LIMITED, and 502 UPSTREAM_ERROR verified');
    } finally {
      childServer.kill();
      await new Promise((resolve) => stubServer.close(resolve));
    }
  });

  console.log('  ⏭️  SKIP  Live XposedOrNot API check (skipped in automated suite to preserve rate limit; stubbed upstream tested)');
} finally {
  if (userId) await query('DELETE FROM users WHERE id = ?', [userId]);
  for (const h of testHashes) {
    await query('DELETE FROM breach_cache WHERE email_hash = ?', [h]);
  }
  await pool.end();
}

// ── Regression: Phase 3 (which runs Phase 2 + Phase 1 + Phase 0) ──────────────
console.log('\n━━━ Running Phase 3 (+ Phase 2 + Phase 1 + Phase 0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase3.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 3 + 2 + 1 + 0 regression suite passed');
} catch {
  fail('Phase 3 + 2 + 1 + 0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 4 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
