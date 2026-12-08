// server/scripts/verify/phase6.mjs
//
// Phase 6 verification script (+ Phase 5, 4, 3, 2, 1, 0 regression checks).
// Run with: npm run verify:phase6 (from server/ or root)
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
import { buildErasureEmail } from '../../src/emails/erasureRequest.template.js';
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
    body: JSON.stringify({ name: 'Phase6 User', email, password: 'Password@123' }),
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

async function addVerifyAndScan(token, phone) {
  const add = await fetch(`${API_BASE}/identifiers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'phone', value: phone }),
  });
  const id = (await add.json()).data.id;
  const otp = await (await fetch(`${API_BASE}/identifiers/${id}/otp/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })).json();
  await fetch(`${API_BASE}/identifiers/${id}/otp/verify`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: otp.data.devOtp }),
  });
  const scanRes = await fetch(`${API_BASE}/scans`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifierId: id }),
  });
  const scanId = (await scanRes.json()).data.id;
  const details = await (await fetch(`${API_BASE}/scans/${scanId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })).json();
  return { identifierId: id, scan: details.data };
}

console.log('\n━━━ ExposureGuard – Phase 6 Verification ━━━\n');

// ── Check 1: Email template contains Ref ER-{id}, source name, raw identifier
await check('Erasure email template includes Ref ER-{id}, source name, and raw identifier', async () => {
  const mail = buildErasureEmail({
    requestId: 42,
    sourceName: 'CityDirectory',
    identifierType: 'phone',
    rawIdentifier: '+919000000001',
    userName: 'Phase6 User',
  });
  if (!mail.subject.includes('Ref ER-42')) throw new Error('Missing Ref ER-42 in subject');
  if (!mail.text.includes('CityDirectory') || !mail.text.includes('+919000000001')) {
    throw new Error('Missing source or raw identifier in email text');
  }
  if (!mail.html.includes('ER-42') || !mail.html.includes('+919000000001')) {
    throw new Error('Missing ER-42 or raw identifier in email HTML');
  }
  pass('Erasure email template builds subject, text, and HTML cleanly');
});

const userAEmail = `verify_p6_a_${Date.now()}@exposureguard.test`;
const userBEmail = `verify_p6_b_${Date.now()}@exposureguard.test`;
let userA = null;
let userB = null;
let adminToken = '';
let pendingRequestId = null;
let demoAFindingIds = [];

try {
  userA = await registerConsentedUser(userAEmail);
  userB = await registerConsentedUser(userBEmail);

  const adminLogin = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@exposureguard.test', password: env.adminSeedPassword }),
  });
  adminToken = (await adminLogin.json()).data.token;

  const { identifierId: phoneAId, scan: scanA } = await addVerifyAndScan(userA.token, '9000000001');
  demoAFindingIds = scanA.findings.map((f) => f.id);

  // ── Check 2: Authorise 5 removable + 1 non-removable ───────────────────────
  await check('Authorising 5 removable + 1 non-removable creates 5 pending (email sent) + 1 not_removable (no raw value)', async () => {
    const res = await fetch(`${API_BASE}/removal-requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingIds: demoAFindingIds }),
    });
    const text = await res.text();
    if (text.includes('9000000001')) {
      throw new Error('Raw phone number leaked in POST /removal-requests response!');
    }
    const body = JSON.parse(text);
    if (res.status !== 201 || !Array.isArray(body.data) || body.data.length !== 6) {
      throw new Error(`Expected 201 with 6 requests, got ${res.status} ${text}`);
    }

    const pending = body.data.filter((r) => r.status === 'pending');
    const locked = body.data.filter((r) => r.status === 'not_removable');
    if (pending.length !== 5 || locked.length !== 1) {
      throw new Error(`Expected 5 pending + 1 not_removable, got ${pending.length} + ${locked.length}`);
    }
    const partnerPending = pending.filter((r) => env.partnerNotifySources.includes(r.sourceSlug));
    const emailPending = pending.filter((r) => !env.partnerNotifySources.includes(r.sourceSlug));

    if (!emailPending.length || !emailPending.every((r) => Boolean(r.emailSentAt))) {
      throw new Error('Expected emailSentAt set for all email-path pending requests');
    }
    if (!partnerPending.every((r) => r.emailSentAt === null)) {
      throw new Error('Expected emailSentAt=null for partner-console pending requests');
    }
    if (locked[0].emailSentAt !== null) {
      throw new Error('not_removable request should not send an email');
    }

    pendingRequestId = emailPending[0].id;
    const [dbRow] = await query('SELECT email_subject FROM removal_requests WHERE id = ?', [pendingRequestId]);
    if (!String(dbRow?.email_subject).includes(`Ref ER-${pendingRequestId}`)) {
      throw new Error(`DB email_subject missing Ref ER-${pendingRequestId}: ${dbRow?.email_subject}`);
    }

    const hasPreview = emailPending.some((r) => Boolean(r.emailPreviewUrl));
    pass(`6 requests created (5 pending + 1 not_removable, previewUrl=${hasPreview ? 'Ethereal' : 'json-fallback'})`);
  });

  // ── Check 3: Duplicate -> 409 CONFLICT; other user -> 404 ──────────────────
  await check('Duplicate finding returns 409 CONFLICT; another user finding returns 404', async () => {
    const dup = await fetch(`${API_BASE}/removal-requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingIds: [demoAFindingIds[0]] }),
    });
    if (dup.status !== 409) throw new Error(`Expected 409 CONFLICT, got ${dup.status}`);

    const cross = await fetch(`${API_BASE}/removal-requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userB.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingIds: [demoAFindingIds[0]] }),
    });
    if (cross.status !== 404) throw new Error(`Expected 404 for cross-user finding, got ${cross.status}`);
    pass('Duplicate request (409) and cross-user finding (404) blocked');
  });

  // ── Check 4: Admin status update, role guard, & source deactivation ─────────
  await check('Admin routes reject regular user (403), update status + resolved_at, and deactivated source is skipped', async () => {
    const forbidden = await fetch(`${API_BASE}/admin/removal-requests`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    });
    if (forbidden.status !== 403) throw new Error(`Expected 403 for user, got ${forbidden.status}`);

    // not_removable without note -> 400
    const missingNote = await fetch(`${API_BASE}/admin/removal-requests/${pendingRequestId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'not_removable' }),
    });
    if (missingNote.status !== 400) throw new Error(`Expected 400 without note, got ${missingNote.status}`);

    // Mark removed -> sets resolvedAt
    const removedRes = await fetch(`${API_BASE}/admin/removal-requests/${pendingRequestId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'removed', note: 'Confirmed via mock reply' }),
    });
    const removedBody = await removedRes.json();
    if (removedRes.status !== 200 || removedBody.data?.status !== 'removed' || !removedBody.data?.resolvedAt) {
      throw new Error(`Admin PATCH failed: ${JSON.stringify(removedBody)}`);
    }

    // User sees updated status via filter (and never sees raw phone)
    const userList = await fetch(`${API_BASE}/removal-requests?status=removed`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    });
    const userListText = await userList.text();
    if (userListText.includes('9000000001')) {
      throw new Error('Raw phone number leaked in GET /removal-requests!');
    }
    const userListBody = JSON.parse(userListText);
    if (!userListBody.data.some((r) => r.id === pendingRequestId)) {
      throw new Error('Updated removed status not visible in GET /removal-requests?status=removed');
    }

    // Admin sees masked requests (never raw phone)
    const adminList = await fetch(`${API_BASE}/admin/removal-requests`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminListText = await adminList.text();
    if (adminListText.includes('9000000001')) {
      throw new Error('Raw phone number leaked in GET /admin/removal-requests!');
    }

    // Deactivate city-directory -> scan skips it (5 hits instead of 6) + edit contactEmail -> restore
    const sourcesBody = await (await fetch(`${API_BASE}/admin/sources`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })).json();
    const cityDir = sourcesBody.data.find((s) => s.slug === 'city-directory');
    if (!cityDir) throw new Error('Missing city-directory source');
    const origContact = cityDir.contactEmail;

    try {
      const editedContact = 'privacy-updated@citydirectory.test';
      const editRes = await fetch(`${API_BASE}/admin/sources/${cityDir.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactEmail: editedContact }),
      });
      const editBody = await editRes.json();
      if (editRes.status !== 200 || editBody.data?.contactEmail !== editedContact) {
        throw new Error(`Admin edit contactEmail failed: ${JSON.stringify(editBody)}`);
      }

      await fetch(`${API_BASE}/admin/sources/${cityDir.id}/active`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      });

      const scanAfterDeactivate = await (await fetch(`${API_BASE}/scans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userA.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifierId: phoneAId }),
      })).json();
      if (scanAfterDeactivate.data?.findingsCount !== 5) {
        throw new Error(`Expected 5 findings after deactivating city-directory, got ${scanAfterDeactivate.data?.findingsCount}`);
      }
    } finally {
      await fetch(`${API_BASE}/admin/sources/${cityDir.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactEmail: origContact, isActive: true }),
      });
    }

    pass('Admin status update, edit contact_email, 403 guard, zero raw PII, and deactivated-source skip verified');
  });

  // ── Check 5: Simulated mailer failure leaves request pending with email_sent_at NULL
  await check('Mailer failure leaves request pending with emailSentAt=null (no crash)', async () => {
    const { scan: scanB } = await addVerifyAndScan(userB.token, '9000000002');
    const findingBId = scanB.findings[0].id;

    const serverEntry = path.resolve(__dirname, '../../src/server.js');
    const failMailServer = spawn(process.execPath, [serverEntry], {
      cwd: path.resolve(__dirname, '../..'),
      env: {
        ...process.env,
        PORT: '5093',
        NODE_ENV: 'test',
        MAIL_MODE: 'fail',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const FAIL_API = 'http://127.0.0.1:5093/api/v1';
    try {
      for (let i = 0; i < 30; i++) {
        try {
          const h = await fetch(`${FAIL_API}/health`);
          if (h.ok) break;
        } catch {
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      const res = await fetch(`${FAIL_API}/removal-requests`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userB.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ findingIds: [findingBId] }),
      });
      const body = await res.json();
      if (res.status !== 201 || body.data?.[0]?.status !== 'pending' || body.data?.[0]?.emailSentAt !== null) {
        throw new Error(`Expected pending with emailSentAt=null, got ${res.status} ${JSON.stringify(body)}`);
      }
      pass('Simulated mailer failure leaves request pending with emailSentAt=null');
    } finally {
      failMailServer.kill();
    }
  });
} finally {
  if (userA?.id) await query('DELETE FROM users WHERE id = ?', [userA.id]);
  if (userB?.id) await query('DELETE FROM users WHERE id = ?', [userB.id]);
  await pool.end();
}

// ── Regression: Phase 5 (runs 4 -> 3 -> 2 -> 1 -> 0) ─────────────────────────
console.log('\n━━━ Running Phase 5 (+ 4, 3, 2, 1, 0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase5.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 5 + 4 + 3 + 2 + 1 + 0 regression suite passed');
} catch {
  fail('Phase 5 + 4 + 3 + 2 + 1 + 0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 6 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
