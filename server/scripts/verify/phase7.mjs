// server/scripts/verify/phase7.mjs
//
// Phase 7 verification script (+ Phase 6..0 regression checks).
// Run with: npm run verify:phase7 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001)
//   4. Client       – npm run dev --prefix client       (:5173)

import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../src/config/env.js';
import { pool, query } from '../../src/config/db.js';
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

async function registerConsentedUser(email) {
  const reg = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Phase7 User', email, password: 'Password@123' }),
  });
  const regBody = await reg.json();
  const token = regBody.data.token;
  await fetch(`${API_BASE}/consent`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: env.consentVersion }),
  });
  return { id: regBody.data.user.id, token };
}

console.log('\n━━━ ExposureGuard – Phase 7 Verification ━━━\n');

const userAEmail = `verify_p7_a_${Date.now()}@exposureguard.test`;
const userBEmail = `verify_p7_b_${Date.now()}@exposureguard.test`;
let userA = null;
let userB = null;

try {
  userA = await registerConsentedUser(userAEmail);
  userB = await registerConsentedUser(userBEmail);

  // ── Check 1: Brand new user summary is all zeros ──────────────────────────
  await check('Brand new user GET /dashboard/summary returns all zeros', async () => {
    const res = await fetch(`${API_BASE}/dashboard/summary`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    });
    const body = await res.json();
    const d = body.data;
    if (
      res.status !== 200 ||
      d.identifiers !== 0 ||
      d.scans !== 0 ||
      d.exposures !== 0 ||
      d.tracked !== 0 ||
      d.removed !== 0 ||
      d.pending !== 0 ||
      d.notRemovable !== 0
    ) {
      throw new Error(`Expected all zeros, got ${JSON.stringify(body)}`);
    }
    pass('New user dashboard summary returns all zeros');
  });

  // ── Check 2: Known data -> exact SQL counts -> admin updates -> counts update
  await check('Dashboard counts match DB truth (6 tracked: 5 pending + 1 notRemovable -> 3 removed + 2 pending) & isolate users', async () => {
    const add = await fetch(`${API_BASE}/identifiers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'phone', value: '9000000001' }),
    });
    const phoneId = (await add.json()).data.id;

    const otp = await (await fetch(`${API_BASE}/identifiers/${phoneId}/otp/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}` },
    })).json();
    await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: otp.data.devOtp }),
    });

    const scanRes = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: phoneId }),
    });
    const scanId = (await scanRes.json()).data.id;
    const scanDetail = await (await fetch(`${API_BASE}/scans/${scanId}`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    })).json();
    const findingIds = scanDetail.data.findings.map((f) => f.id);

    const reqRes = await fetch(`${API_BASE}/removal-requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingIds }),
    });
    const createdReqs = (await reqRes.json()).data;

    // Before admin marks any removed: tracked=6, pending=5, notRemovable=1, removed=0
    const s1 = await (await fetch(`${API_BASE}/dashboard/summary`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    })).json();
    if (
      s1.data.identifiers !== 1 ||
      s1.data.scans !== 1 ||
      s1.data.exposures !== 6 ||
      s1.data.tracked !== 6 ||
      s1.data.pending !== 5 ||
      s1.data.notRemovable !== 1 ||
      s1.data.removed !== 0
    ) {
      throw new Error(`Unexpected initial summary: ${JSON.stringify(s1.data)}`);
    }

    // Admin marks 3 pending requests as removed
    const adminLogin = await (await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@exposureguard.test', password: env.adminSeedPassword }),
    })).json();
    const adminToken = adminLogin.data.token;

    const pendingIds = createdReqs.filter((r) => r.status === 'pending').slice(0, 3).map((r) => r.id);
    for (const rid of pendingIds) {
      await fetch(`${API_BASE}/admin/removal-requests/${rid}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'removed', note: 'Verified removed' }),
      });
    }

    const s2Text = await (await fetch(`${API_BASE}/dashboard/summary`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    })).text();
    if (s2Text.includes('9000000001')) throw new Error('Raw phone leaked in dashboard summary');
    const s2 = JSON.parse(s2Text).data;
    if (s2.tracked !== 6 || s2.removed !== 3 || s2.pending !== 2 || s2.notRemovable !== 1) {
      throw new Error(`Unexpected post-admin summary: ${JSON.stringify(s2)}`);
    }

    // User B still sees all zeros
    const sB = await (await fetch(`${API_BASE}/dashboard/summary`, {
      headers: { Authorization: `Bearer ${userB.token}` },
    })).json();
    if (sB.data.tracked !== 0 || sB.data.exposures !== 0) {
      throw new Error(`User B saw User A counts: ${JSON.stringify(sB.data)}`);
    }

    pass('Dashboard SQL counts (6->3 removed, 2 pending, 1 locked) & user isolation verified');
  });
} finally {
  if (userA?.id) await query('DELETE FROM users WHERE id = ?', [userA.id]);
  if (userB?.id) await query('DELETE FROM users WHERE id = ?', [userB.id]);
  await pool.end();
}

// ── Regression: Phase 6 (runs 5 -> 4 -> 3 -> 2 -> 1 -> 0) ─────────────────────
console.log('\n━━━ Running Phase 6 (+ 5..0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase6.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 6..0 regression suite passed');
} catch {
  fail('Phase 6..0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 7 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
