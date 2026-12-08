// server/scripts/verify/phase2.mjs
//
// Phase 2 verification script (+ Phase 1 & Phase 0 regression checks).
// Run with: npm run verify:phase2 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001, for regression)
//   4. Client       – npm run dev --prefix client       (:5173, for regression)

import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../src/config/env.js';
import { pool, query } from '../../src/config/db.js';
import { preflight } from './_preflight.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_BASE = `http://localhost:${env.port}/api/v1`;

await preflight({ checkDb: true, serverUrl: `http://localhost:${env.port}` });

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
    const detail = err.cause ? `${err.message} (${err.cause.code || err.cause.message})` : (err.message || String(err));
    fail(label, detail);
  }
}

console.log('\n━━━ ExposureGuard – Phase 2 Verification ━━━\n');
console.log('NOTE: MySQL, server (:5000), mock-sources (:5001) and client (:5173) must be running.\n');

const testEmail = `verify_p2_${Date.now()}@exposureguard.test`;
const testPassword = 'Password@123';
let userToken = '';
let adminToken = '';

try {
  // ── Check 1: Weak password rejected with 400 VALIDATION_ERROR ───────────────
  await check('Register with weak password returns 400 VALIDATION_ERROR', async () => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: testEmail, password: '123' }),
    });
    if (res.status !== 400) throw new Error(`Expected 400, got ${res.status}`);
    const body = await res.json();
    if (body.error?.code !== 'VALIDATION_ERROR') throw new Error(`Expected VALIDATION_ERROR, got ${body.error?.code}`);
    if (!Array.isArray(body.error?.details) || body.error.details.length === 0) {
      throw new Error('Expected field-level details array');
    }
    pass('Weak password returns 400 VALIDATION_ERROR with details');
  });

  // ── Check 2: Register ok -> 201 + token, no password_hash ──────────────────
  await check('Register valid user returns 201 with token and no password_hash', async () => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Phase2 User', email: testEmail, password: testPassword }),
    });
    if (res.status !== 201) throw new Error(`Expected 201, got ${res.status}`);
    const body = await res.json();
    if (!body.success || !body.data?.token || !body.data?.user?.id) {
      throw new Error(`Unexpected payload: ${JSON.stringify(body)}`);
    }
    if ('password_hash' in body.data.user || 'password' in body.data.user) {
      throw new Error('Password or password_hash leaked in register response');
    }
    userToken = body.data.token;
    pass('Register valid user returns 201 + token without password_hash');
  });

  // ── Check 3: Duplicate email -> 409 CONFLICT ───────────────────────────────
  await check('Duplicate email registration returns 409 CONFLICT', async () => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Phase2 User', email: testEmail, password: testPassword }),
    });
    if (res.status !== 409) throw new Error(`Expected 409, got ${res.status}`);
    const body = await res.json();
    if (body.error?.code !== 'CONFLICT') throw new Error(`Expected CONFLICT, got ${body.error?.code}`);
    pass('Duplicate email returns 409 CONFLICT');
  });

  // ── Check 4: Password hash in DB starts with $2 and != plaintext ───────────
  await check('DB password_hash is bcrypt ($2...) and not plaintext', async () => {
    const rows = await query('SELECT password_hash FROM users WHERE email = ?', [testEmail]);
    if (rows.length !== 1) throw new Error('User not found in DB');
    const hash = rows[0].password_hash;
    if (hash === testPassword || !hash.startsWith('$2')) {
      throw new Error(`Unexpected password_hash: ${hash}`);
    }
    pass('DB password_hash is a bcrypt hash starting with $2');
  });

  // ── Check 5: Login wrong password -> 401; correct -> 200 + token ───────────
  await check('Login rejects wrong password (401) and accepts valid password (200)', async () => {
    const bad = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword1' }),
    });
    if (bad.status !== 401) throw new Error(`Expected 401 for wrong password, got ${bad.status}`);

    const good = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    if (good.status !== 200) throw new Error(`Expected 200 for valid login, got ${good.status}`);
    const body = await good.json();
    if (!body.data?.token || 'password_hash' in body.data.user) {
      throw new Error('Missing token or leaked password_hash in login response');
    }
    userToken = body.data.token;
    pass('Login rejects wrong password (401) and issues JWT on valid login (200)');
  });

  // ── Check 6: /auth/me without token -> 401; with token -> user ─────────────
  await check('GET /auth/me requires token (401) and returns safe user profile (200)', async () => {
    const unauth = await fetch(`${API_BASE}/auth/me`);
    if (unauth.status !== 401) throw new Error(`Expected 401 without token, got ${unauth.status}`);

    const authRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    if (authRes.status !== 200) throw new Error(`Expected 200 with token, got ${authRes.status}`);
    const body = await authRes.json();
    if (body.data?.email !== testEmail || 'password_hash' in body.data) {
      throw new Error(`Unexpected /auth/me payload: ${JSON.stringify(body)}`);
    }
    pass('GET /auth/me enforces auth (401) and returns safe user profile (200)');
  });

  // ── Check 7: Admin-only route returns 403 for user, 200 for admin ──────────
  await check('Admin route returns 403 FORBIDDEN for user and 200 for seeded admin', async () => {
    const userRes = await fetch(`${API_BASE}/admin/ping`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    if (userRes.status !== 403) throw new Error(`Expected 403 for normal user, got ${userRes.status}`);

    const adminLogin = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@exposureguard.test',
        password: env.adminSeedPassword,
      }),
    });
    if (adminLogin.status !== 200) throw new Error(`Admin login failed with ${adminLogin.status}`);
    const adminBody = await adminLogin.json();
    adminToken = adminBody.data.token;

    const adminRes = await fetch(`${API_BASE}/admin/ping`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (adminRes.status !== 200) throw new Error(`Expected 200 for admin, got ${adminRes.status}`);
    pass('Admin route returns 403 for regular user and 200 for admin');
  });

  // ── Check 8: Consent lifecycle & requireConsent guard ──────────────────────
  await check('Consent flow: accepted:false -> 403 CONSENT_REQUIRED -> POST /consent -> passes', async () => {
    const before = await fetch(`${API_BASE}/consent/current`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const beforeBody = await before.json();
    if (beforeBody.data?.accepted !== false) {
      throw new Error(`Expected accepted:false before consent, got ${JSON.stringify(beforeBody)}`);
    }

    const blocked = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    if (blocked.status !== 403) throw new Error(`Expected 403 before consent, got ${blocked.status}`);
    const blockedBody = await blocked.json();
    if (blockedBody.error?.code !== 'CONSENT_REQUIRED') {
      throw new Error(`Expected CONSENT_REQUIRED, got ${blockedBody.error?.code}`);
    }

    const acceptRes = await fetch(`${API_BASE}/consent`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ version: env.consentVersion }),
    });
    if (acceptRes.status !== 200) throw new Error(`POST /consent failed: ${acceptRes.status}`);

    const after = await fetch(`${API_BASE}/consent/current`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const afterBody = await after.json();
    if (afterBody.data?.accepted !== true || !afterBody.data?.agreedAt) {
      throw new Error(`Expected accepted:true with agreedAt, got ${JSON.stringify(afterBody)}`);
    }

    const allowed = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    // Empty {} now reaches express-validator (400 VALIDATION_ERROR) rather than 403 CONSENT_REQUIRED
    if (allowed.status === 403 || allowed.status >= 500) {
      throw new Error(`Expected consent guard to pass after POST /consent, got HTTP ${allowed.status}`);
    }

    pass('Consent lifecycle works and requireConsent blocks (403) before consent and passes after');
  });

  // ── Check 9: Rate limiter on /auth/login (11th attempt -> 429) ─────────────
  // Use a unique throwaway email so this check never locks out testEmail, admin,
  // or manual browser logins, making verify:phase2 repeatable back-to-back.
  await check('Rapid bad logins hit 429 RATE_LIMITED on the 11th attempt', async () => {
    const ratelimitEmail = `verify_rl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@exposureguard.test`;
    let got429At = -1;
    let statusAt429Body = null;
    for (let i = 1; i <= 11; i++) {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: ratelimitEmail, password: 'WrongPassword1' }),
      });
      if (res.status === 429) {
        got429At = i;
        statusAt429Body = await res.json();
        break;
      }
      if (res.status !== 401) {
        throw new Error(`Expected 401 on attempt ${i}, got ${res.status}`);
      }
    }
    if (got429At !== 11) throw new Error(`Expected 429 on attempt 11, got ${got429At}`);
    if (statusAt429Body?.error?.code !== 'RATE_LIMITED') {
      throw new Error(`Expected code RATE_LIMITED, got ${statusAt429Body?.error?.code}`);
    }
    pass('Login rate limiter enforced on 11th attempt (429 RATE_LIMITED)');
  });
} finally {
  // Clean up test user (cascade deletes consent row too)
  await query('DELETE FROM users WHERE email = ?', [testEmail]);
  await pool.end();
}

// ── Regression: Phase 1 (which also runs Phase 0) ───────────────────────────
console.log('\n━━━ Running Phase 1 (+ Phase 0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase1.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 1 + Phase 0 regression suite passed');
} catch {
  fail('Phase 1 + Phase 0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 2 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
