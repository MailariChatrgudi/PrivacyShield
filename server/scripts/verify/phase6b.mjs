// server/scripts/verify/phase6b.mjs
//
// Phase 6B verification script (Partner Console closed-loop simulation + Phases 6..0 regression).
// Run with: npm run verify:phase6b (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001)
//   4. Client       – npm run dev --prefix client       (:5173, for regression)

import crypto from 'crypto';
import fs from 'fs';
import * as cheerio from 'cheerio';
import { execFileSync, spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../src/config/env.js';
import { pool, query } from '../../src/config/db.js';
import { preflight } from './_preflight.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PEOPLE_JSON_PATH = path.resolve(__dirname, '../../../mock-sources/src/people.json');
const API_BASE = `http://localhost:${env.port}/api/v1`;
const MOCK_BASE = env.mockSourcesUrl;

await preflight({
  checkDb: true,
  serverUrl: `http://localhost:${env.port}`,
  mockUrl: MOCK_BASE,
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

function sign(payload) {
  return crypto.createHmac('sha256', env.partnerWebhookSecret).update(payload).digest('hex');
}

async function setupScannedDemoA(email) {
  const reg = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Phase6B User', email, password: 'Password@123' }),
  });
  const regBody = await reg.json();
  const { id: userId, token } = { id: regBody.data.user.id, token: regBody.data.token };

  await fetch(`${API_BASE}/consent`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: env.consentVersion }),
  });

  const add = await fetch(`${API_BASE}/identifiers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'phone', value: '9000000001' }),
  });
  const phoneId = (await add.json()).data.id;

  const otp = await (await fetch(`${API_BASE}/identifiers/${phoneId}/otp/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })).json();
  await fetch(`${API_BASE}/identifiers/${phoneId}/otp/verify`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: otp.data.devOtp }),
  });

  const scanRes = await fetch(`${API_BASE}/scans`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifierId: phoneId }),
  });
  const scanId = (await scanRes.json()).data.id;
  const details = await (await fetch(`${API_BASE}/scans/${scanId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })).json();

  return { userId, token, phoneId, findings: details.data.findings };
}

console.log('\n━━━ ExposureGuard – Phase 6B Verification ━━━\n');

const userAEmail = `verify_p6b_a_${Date.now()}@exposureguard.test`;
const userBEmail = `verify_p6b_b_${Date.now()}@exposureguard.test`;
let userA = null;
let userB = null;

try {
  // Start from clean demo mock listings & empty inbox
  await fetch(`${MOCK_BASE}/partner/api/reset`, { method: 'POST' });

  userA = await setupScannedDemoA(userAEmail);
  const loanFindingA = userA.findings.find((f) => f.source === 'LoanLeadsHub');
  const cityFindingA = userA.findings.find((f) => f.source === 'CityDirectory');
  if (!loanFindingA || !cityFindingA) {
    throw new Error('Demo A scan missing LoanLeadsHub or CityDirectory finding');
  }

  let loanRefA = '';
  let loanReqAId = null;

  // ── Check 1: Partner UI + LoanLeadsHub sends notification (no email) + CityDirectory sends email
  await check('LoanLeadsHub notifies partner console (no email, masked phone); CityDirectory sends email', async () => {
    const uiRes = await fetch(`${MOCK_BASE}/partner`);
    const uiHtml = await uiRes.text();
    if (uiRes.status !== 200 || !uiHtml.includes('LoanLeadsHub')) {
      throw new Error(`Partner UI check failed: HTTP ${uiRes.status}`);
    }

    const authRes = await fetch(`${API_BASE}/removal-requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingIds: [loanFindingA.id, cityFindingA.id] }),
    });
    const authBody = await authRes.json();
    if (authRes.status !== 201 || authBody.data?.length !== 2) {
      throw new Error(`Authorise failed: ${authRes.status} ${JSON.stringify(authBody)}`);
    }

    const loanReq = authBody.data.find((r) => r.source === 'LoanLeadsHub');
    const cityReq = authBody.data.find((r) => r.source === 'CityDirectory');
    if (!loanReq || loanReq.status !== 'pending' || loanReq.emailSentAt !== null || !loanReq.partnerNotified) {
      throw new Error(`Invalid LoanLeadsHub request state: ${JSON.stringify(loanReq)}`);
    }
    if (!cityReq || cityReq.status !== 'pending' || !cityReq.emailSentAt) {
      throw new Error(`Invalid CityDirectory request state: ${JSON.stringify(cityReq)}`);
    }

    loanReqAId = loanReq.id;
    loanRefA = `ER-${loanReq.id}`;

    const [dbRow] = await query(
      'SELECT email_subject, email_sent_at FROM removal_requests WHERE id = ?',
      [loanReqAId]
    );
    if (dbRow.email_subject !== null || dbRow.email_sent_at !== null) {
      throw new Error(`Expected NULL email columns for partner request, got ${JSON.stringify(dbRow)}`);
    }

    const inboxText = await (await fetch(`${MOCK_BASE}/partner/api/inbox`)).text();
    if (inboxText.includes('9000000001')) {
      throw new Error('Raw phone leaked in GET /partner/api/inbox!');
    }
    const inboxBody = JSON.parse(inboxText);
    const card = inboxBody.items?.find((i) => i.ref === loanRefA);
    if (!card || !card.maskedPhone.endsWith('001') || inboxBody.unreadCount < 1) {
      throw new Error(`Notification card missing in partner inbox: ${inboxText}`);
    }

    pass('Partner notification queued (no email, masked phone) while email source sent email');
  });

  // ── Check 2: Bad HMAC signatures rejected (401) ─────────────────────────────
  await check('Bad HMAC signature rejected with 401 on partner inbox & server webhook', async () => {
    const inboxBad = await fetch(`${MOCK_BASE}/partner/api/inbox`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Signature': 'deadbeef' },
      body: JSON.stringify({ ref: 'ER-999', phone: '9000000001' }),
    });
    if (inboxBad.status !== 401) throw new Error(`Expected 401 on /partner/api/inbox, got ${inboxBad.status}`);

    const webhookBad = await fetch(`${API_BASE}/webhooks/partner-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Signature': 'deadbeef' },
      body: JSON.stringify({ ref: loanRefA, decision: 'approved' }),
    });
    if (webhookBad.status !== 401) {
      throw new Error(`Expected 401 on /webhooks/partner-decision, got ${webhookBad.status}`);
    }

    pass('Invalid HMAC signatures rejected (401) on both inbox and webhook');
  });

  // ── Check 3: Approve deletes from loan-leads & marks removed via webhook; others intact
  await check('Approve deletes listing from loan-leads, fires webhook -> removed, leaves other sources intact', async () => {
    const decRes = await fetch(`${MOCK_BASE}/partner/api/inbox/${loanRefA}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'approved' }),
    });
    const decBody = await decRes.json();
    if (decRes.status !== 200 || !decBody.listingRemoved || decBody.webhookStatus !== 200) {
      throw new Error(`Approve failed: ${JSON.stringify(decBody)}`);
    }

    const reqsBody = await (await fetch(`${API_BASE}/removal-requests?status=removed`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    })).json();
    const updated = reqsBody.data.find((r) => r.id === loanReqAId);
    if (!updated || updated.status !== 'removed' || !updated.resolvedAt) {
      throw new Error(`Expected removed + resolvedAt, got ${JSON.stringify(updated)}`);
    }

    const loanHtml = await (await fetch(`${MOCK_BASE}/site/loan-leads/directory?phone=9000000001`)).text();
    const $loan = cheerio.load(loanHtml);
    if ($loan('.no-results').length !== 1 || $loan('.listing-card').length !== 0) {
      throw new Error('Expected .no-results and 0 listing cards on loan-leads after approval');
    }

    const cityHtml = await (await fetch(`${MOCK_BASE}/site/city-directory/directory?phone=9000000001`)).text();
    const $city = cheerio.load(cityHtml);
    if ($city('.no-results').length > 0 || $city('.listing-card').length === 0) {
      throw new Error('CityDirectory should remain unaffected when loan-leads approves');
    }

    const peopleAfterApprove = JSON.parse(fs.readFileSync(PEOPLE_JSON_PATH, 'utf8'));
    const demoAAfterApprove = peopleAfterApprove.find((p) => p.phone === '9000000001');
    if (!demoAAfterApprove || demoAAfterApprove.sites.includes('loan-leads')) {
      throw new Error('Expected people.json on disk to remove loan-leads after approval');
    }

    pass('Approve deleted loan-leads listing (incl. people.json), triggered webhook -> removed, and isolated other sites');
  });

  // ── Check 4: Reset restores loan-leads + Reject sets not_removable + idempotency + 404
  await check('Reset restores listing; Reject sets not_removable + reason; repeat/non-pending ignored; unknown 404', async () => {
    const resetRes = await fetch(`${MOCK_BASE}/partner/api/reset`, { method: 'POST' });
    const resetBody = await resetRes.json();
    if (resetRes.status !== 200 || resetBody.inboxCount !== 0) {
      throw new Error(`Reset failed: ${JSON.stringify(resetBody)}`);
    }

    const peopleAfterReset = JSON.parse(fs.readFileSync(PEOPLE_JSON_PATH, 'utf8'));
    const demoAAfterReset = peopleAfterReset.find((p) => p.phone === '9000000001');
    if (!demoAAfterReset || !demoAAfterReset.sites.includes('loan-leads')) {
      throw new Error('Expected people.json on disk to restore loan-leads after reset');
    }

    const restoredHtml = await (await fetch(`${MOCK_BASE}/site/loan-leads/directory?phone=9000000001`)).text();
    const $restored = cheerio.load(restoredHtml);
    if ($restored('.no-results').length > 0 || $restored('.listing-card').length === 0) {
      throw new Error('Expected loan-leads listing restored after reset');
    }

    userB = await setupScannedDemoA(userBEmail);
    const loanFindingB = userB.findings.find((f) => f.source === 'LoanLeadsHub');
    const authB = await (await fetch(`${API_BASE}/removal-requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userB.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingIds: [loanFindingB.id] }),
    })).json();
    const reqBId = authB.data[0].id;
    const refB = `ER-${reqBId}`;

    const reason = 'Pending dispute or verification mismatch';
    const rejRes = await fetch(`${MOCK_BASE}/partner/api/inbox/${refB}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'rejected', reason }),
    });
    if (rejRes.status !== 200) throw new Error(`Reject failed: HTTP ${rejRes.status}`);

    const listB = await (await fetch(`${API_BASE}/removal-requests`, {
      headers: { Authorization: `Bearer ${userB.token}` },
    })).json();
    const rowB = listB.data.find((r) => r.id === reqBId);
    if (!rowB || rowB.status !== 'not_removable' || rowB.adminNote !== reason) {
      throw new Error(`Expected not_removable with reason, got ${JSON.stringify(rowB)}`);
    }

    // Repeat/flip attempt against non-pending request -> ignored cleanly
    const repeatPayload = JSON.stringify({ ref: refB, decision: 'approved' });
    const repeatRes = await fetch(`${API_BASE}/webhooks/partner-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Signature': sign(repeatPayload) },
      body: repeatPayload,
    });
    const repeatBody = await repeatRes.json();
    if (repeatRes.status !== 200 || !repeatBody.data?.ignored || repeatBody.data?.status !== 'not_removable') {
      throw new Error(`Expected idempotent ignore on non-pending webhook, got ${JSON.stringify(repeatBody)}`);
    }

    // Unknown ref -> 404
    const unknownPayload = JSON.stringify({ ref: 'ER-99999999', decision: 'approved' });
    const unknownRes = await fetch(`${API_BASE}/webhooks/partner-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Signature': sign(unknownPayload) },
      body: unknownPayload,
    });
    if (unknownRes.status !== 404) {
      throw new Error(`Expected 404 for unknown ref, got ${unknownRes.status}`);
    }

    pass('Reset, reject reason -> not_removable, webhook idempotency, and 404 unknown ref verified');
  });

  // ── Check 5: Unreachable partner inbox leaves request pending (no crash)
  await check('Partner notify failure leaves request pending without throwing', async () => {
    await fetch(`${MOCK_BASE}/partner/api/reset`, { method: 'POST' });
    const scan2 = await (await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userB.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifierId: userB.phoneId }),
    })).json();
    const detail2 = await (await fetch(`${API_BASE}/scans/${scan2.data.id}`, {
      headers: { Authorization: `Bearer ${userB.token}` },
    })).json();
    const freshLoanFinding = detail2.data.findings.find((f) => f.source === 'LoanLeadsHub');

    const serverEntry = path.resolve(__dirname, '../../src/server.js');
    const unreachableServer = spawn(process.execPath, [serverEntry], {
      cwd: path.resolve(__dirname, '../..'),
      env: {
        ...process.env,
        PORT: '5094',
        NODE_ENV: 'test',
        MOCK_SOURCES_URL: 'http://127.0.0.1:59999',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const DOWN_API = 'http://127.0.0.1:5094/api/v1';
    try {
      for (let i = 0; i < 30; i++) {
        try {
          const h = await fetch(`${DOWN_API}/health`);
          if (h.ok) break;
        } catch {
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      const res = await fetch(`${DOWN_API}/removal-requests`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userB.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ findingIds: [freshLoanFinding.id] }),
      });
      const body = await res.json();
      if (
        res.status !== 201 ||
        body.data?.[0]?.status !== 'pending' ||
        body.data?.[0]?.partnerNotified !== false ||
        body.data?.[0]?.emailSentAt !== null
      ) {
        throw new Error(`Expected pending with partnerNotified=false, got ${res.status} ${JSON.stringify(body)}`);
      }
      pass('Partner notify outage leaves request pending with no crash');
    } finally {
      unreachableServer.kill();
    }
  });
} finally {
  await fetch(`${MOCK_BASE}/partner/api/reset`, { method: 'POST' }).catch(() => {});
  if (userA?.userId) await query('DELETE FROM users WHERE id = ?', [userA.userId]);
  if (userB?.userId) await query('DELETE FROM users WHERE id = ?', [userB.userId]);
  await pool.end();
}

// ── Regression: Phase 6..0 ────────────────────────────────────────────────────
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
console.log(`\n━━━ Phase 6B Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
