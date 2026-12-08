// server/scripts/verify/phase5.mjs
//
// Phase 5 verification script (+ Phase 4, 3, 2, 1, 0 regression checks).
// Run with: npm run verify:phase5 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001)
//   4. Client       – npm run dev --prefix client       (:5173, for regression)

import { execFileSync, spawn } from 'child_process';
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

async function registerConsentedUser(baseApi, email) {
  const reg = await fetch(`${baseApi}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Phase5 Tester', email, password: 'Password@123' }),
  });
  const regBody = await reg.json();
  const token = regBody.data.token;
  await fetch(`${baseApi}/consent`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: env.consentVersion }),
  });
  return { id: regBody.data.user.id, token };
}

async function addAndVerifyPhone(baseApi, token, phone) {
  const add = await fetch(`${baseApi}/identifiers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'phone', value: phone }),
  });
  const addBody = await add.json();
  const id = addBody.data.id;

  const otpSend = await fetch(`${baseApi}/identifiers/${id}/otp/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const otpBody = await otpSend.json();

  await fetch(`${baseApi}/identifiers/${id}/otp/verify`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: otpBody.data.devOtp }),
  });

  return id;
}

console.log('\n━━━ ExposureGuard – Phase 5 Verification ━━━\n');

const userAEmail = `verify_p5_a_${Date.now()}@exposureguard.test`;
const userBEmail = `verify_p5_b_${Date.now()}@exposureguard.test`;
let userA = null;
let userB = null;
let demoAScan1Id = null;
let demoAPhoneId = null;

try {
  userA = await registerConsentedUser(API_BASE, userAEmail);
  userB = await registerConsentedUser(API_BASE, userBEmail);

  demoAPhoneId = await addAndVerifyPhone(API_BASE, userA.token, '9000000001');
  const demoBPhoneId = await addAndVerifyPhone(API_BASE, userA.token, '9000000002');
  const demoCPhoneId = await addAndVerifyPhone(API_BASE, userA.token, '9000000003');

  // ── Check 1: Demo A scan (6 findings: 5 removable, 1 not), masked, fast ────
  await check('Demo A (9000000001) scan returns 6 masked findings (5 removable, 1 not) under 3 s', async () => {
    const t0 = Date.now();
    const res = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: demoAPhoneId }),
    });
    const elapsed = Date.now() - t0;
    const body = await res.json();
    if (res.status !== 201 || body.data?.status !== 'completed') {
      throw new Error(`Expected 201 completed, got ${res.status} ${JSON.stringify(body)}`);
    }
    if (elapsed > 3000) throw new Error(`Scan took ${elapsed}ms (> 3000ms)`);

    demoAScan1Id = body.data.id;
    const detailRes = await fetch(`${API_BASE}/scans/${demoAScan1Id}`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    });
    const detailText = await detailRes.text();
    if (detailText.includes('9000000001')) {
      throw new Error('Raw phone number leaked in GET /scans/:id!');
    }
    const detail = JSON.parse(detailText).data;
    if (detail.findings.length !== 6) {
      throw new Error(`Expected 6 findings for Demo A, got ${detail.findings.length}`);
    }
    const removable = detail.findings.filter((f) => f.removable).length;
    const locked = detail.findings.filter((f) => !f.removable).length;
    if (removable !== 5 || locked !== 1) {
      throw new Error(`Expected 5 removable + 1 not removable, got ${removable} + ${locked}`);
    }
    if (!detail.findings.every((f) => f.maskedSnippet === '+91 XXXXX XX001')) {
      throw new Error('Unexpected maskedSnippet format');
    }
    pass(`Demo A scan completed in ${elapsed}ms: 6 masked findings (5 removable, 1 not)`);
  });

  // ── Check 2: Demo B (1 finding) and Demo C (0 findings, completed) ─────────
  await check('Demo B (9000000002) returns 1 finding; Demo C (9000000003) returns 0 findings', async () => {
    const resB = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: demoBPhoneId }),
    });
    const bBody = await resB.json();
    if (resB.status !== 201 || bBody.data?.findingsCount !== 1) {
      throw new Error(`Expected 1 finding for Demo B, got ${JSON.stringify(bBody)}`);
    }

    const resC = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: demoCPhoneId }),
    });
    const cBody = await resC.json();
    if (resC.status !== 201 || cBody.data?.status !== 'completed' || cBody.data?.findingsCount !== 0) {
      throw new Error(`Expected completed with 0 findings for Demo C, got ${JSON.stringify(cBody)}`);
    }
    pass('Demo B (1 finding) and Demo C (0 findings, completed) verified');
  });

  // ── Check 3: Cross-user isolation & re-scan keeps history ──────────────────
  await check('Another user cannot read my scan (404) and re-scan preserves old scan row', async () => {
    const cross = await fetch(`${API_BASE}/scans/${demoAScan1Id}`, {
      headers: { Authorization: `Bearer ${userB.token}` },
    });
    if (cross.status !== 404) {
      throw new Error(`Expected 404 for another user reading scan, got ${cross.status}`);
    }

    const rescan = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: demoAPhoneId }),
    });
    const rescanBody = await rescan.json();
    if (rescan.status !== 201 || rescanBody.data.id === demoAScan1Id) {
      throw new Error('Re-scan did not create a new scan row');
    }

    const listRes = await fetch(`${API_BASE}/scans`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    });
    const listBody = await listRes.json();
    const ids = new Set(listBody.data.map((s) => s.id));
    if (!ids.has(demoAScan1Id) || !ids.has(rescanBody.data.id)) {
      throw new Error('Both old and new scans should remain in GET /scans');
    }
    pass('Cross-user access blocked (404) and re-scan creates new row while keeping old scan');
  });

  // ── Check 4: Partial scan (MOCK_FAIL_SLUG) & duplicate parallel scan (409) ─
  await check('MOCK_FAIL_SLUG yields partial scan with remaining findings; parallel scan returns 409 CONFLICT', async () => {
    const mockEntry = path.resolve(__dirname, '../../../mock-sources/src/server.js');
    const serverEntry = path.resolve(__dirname, '../../src/server.js');

    const failSlowMock = spawn(process.execPath, [mockEntry], {
      env: {
        ...process.env,
        MOCK_PORT: '5095',
        MOCK_FAIL_SLUG: 'city-directory',
        MOCK_SLOW_SLUG: 'job-board',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const testApiServer = spawn(process.execPath, [serverEntry], {
      cwd: path.resolve(__dirname, '../..'),
      env: {
        ...process.env,
        PORT: '5096',
        NODE_ENV: 'test',
        MOCK_SOURCES_URL: 'http://127.0.0.1:5095',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const TEST_API = 'http://127.0.0.1:5096/api/v1';

    try {
      for (let i = 0; i < 30; i++) {
        try {
          const [m, s] = await Promise.all([
            fetch('http://127.0.0.1:5095/health'),
            fetch(`${TEST_API}/health`),
          ]);
          if (m.ok && s.ok) break;
        } catch {
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      // Fire two concurrent scans on Demo A while job-board delays 2s
      const p1 = fetch(`${TEST_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: demoAPhoneId }),
      });

      // Slight delay so scan #1 has created its 'running' row before scan #2 arrives
      await new Promise((r) => setTimeout(r, 250));

      const p2 = fetch(`${TEST_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: demoAPhoneId }),
      });

      const [r1, r2] = await Promise.all([p1, p2]);
      const b1 = await r1.json();
      const b2 = await r2.json();

      if (r2.status !== 409 || b2.error?.code !== 'CONFLICT') {
        throw new Error(`Expected 409 CONFLICT on duplicate parallel scan, got ${r2.status} ${JSON.stringify(b2)}`);
      }
      if (r1.status !== 201 || b1.data?.status !== 'partial') {
        throw new Error(`Expected 201 partial scan with MOCK_FAIL_SLUG, got ${r1.status} ${JSON.stringify(b1)}`);
      }
      if (b1.data?.findingsCount !== 5 || !String(b1.data?.errorMessage).includes('CityDirectory')) {
        throw new Error(`Expected 5 remaining findings and CityDirectory in errorMessage, got ${JSON.stringify(b1.data)}`);
      }

      pass('Partial scan (5/6 findings saved, CityDirectory reported) & parallel 409 CONFLICT verified');
    } finally {
      testApiServer.kill();
      failSlowMock.kill();
    }
  });

  // ── Check 5: All sources failing -> failed status ──────────────────────────
  await check('When all listing sources fail/unreachable, scan ends with status "failed"', async () => {
    const serverEntry = path.resolve(__dirname, '../../src/server.js');
    const deadUpstreamServer = spawn(process.execPath, [serverEntry], {
      cwd: path.resolve(__dirname, '../..'),
      env: {
        ...process.env,
        PORT: '5094',
        NODE_ENV: 'test',
        MOCK_SOURCES_URL: 'http://127.0.0.1:59994',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const DEAD_API = 'http://127.0.0.1:5094/api/v1';
    try {
      for (let i = 0; i < 30; i++) {
        try {
          const h = await fetch(`${DEAD_API}/health`);
          if (h.ok) break;
        } catch {
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      const res = await fetch(`${DEAD_API}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: demoAPhoneId }),
      });
      const body = await res.json();
      if (res.status !== 201 || body.data?.status !== 'failed' || !body.data?.errorMessage) {
        throw new Error(`Expected failed status with errorMessage, got ${res.status} ${JSON.stringify(body)}`);
      }
      pass('All-sources-failing scan properly marked status="failed" with errorMessage');
    } finally {
      deadUpstreamServer.kill();
    }
  });
} finally {
  if (userA?.id) await query('DELETE FROM users WHERE id = ?', [userA.id]);
  if (userB?.id) await query('DELETE FROM users WHERE id = ?', [userB.id]);
  await pool.end();
}

// ── Regression: Phase 4 (which runs 3 -> 2 -> 1 -> 0) ─────────────────────────
console.log('\n━━━ Running Phase 4 (+ 3, 2, 1, 0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase4.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 4 + 3 + 2 + 1 + 0 regression suite passed');
} catch {
  fail('Phase 4 + 3 + 2 + 1 + 0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 5 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
