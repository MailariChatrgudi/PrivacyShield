// server/scripts/verify/phase1.mjs
//
// Phase 1 verification script (+ Phase 0 regression checks).
// Run with: npm run verify:phase1 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL 8+ running with credentials in server/.env
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001, for Phase 0 regression)
//   4. Client       – npm run dev --prefix client       (:5173, for Phase 0 regression)

import { execFileSync } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../src/config/env.js';
import { pool, query, withTransaction } from '../../src/config/db.js';
import { runMigrations } from '../../src/db/migrate.js';
import { runSeeds } from '../../src/db/seed.js';
import { preflight } from './_preflight.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER = `http://localhost:${env.port}`;
const API_BASE = `${SERVER}/api/v1`;

await preflight({ checkDb: true, serverUrl: SERVER });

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

console.log('\n━━━ ExposureGuard – Phase 1 Verification ━━━\n');
console.log('NOTE: MySQL, server (:5000), mock-sources (:5001) and client (:5173) must be running.\n');

// ── Check 1: All expected tables exist in information_schema ─────────────────
await check('All 10 schema tables + schema_migrations exist', async () => {
  const expected = [
    'schema_migrations',
    'users',
    'consents',
    'monitored_identifiers',
    'otp_codes',
    'sources',
    'breach_cache',
    'scans',
    'findings',
    'removal_requests',
    'audit_logs',
  ];
  const rows = await query(
    'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?',
    [env.db.name]
  );
  const found = new Set(rows.map((r) => r.TABLE_NAME));
  const missing = expected.filter((t) => !found.has(t));
  if (missing.length > 0) {
    throw new Error(`Missing tables: ${missing.join(', ')}`);
  }
  pass(`All ${expected.length} expected tables exist in ${env.db.name}`);
});

// ── Check 2: Full cascade delete across all user-owned tables ────────────────
await check('Full cascade: user -> consent -> identifier -> otp -> scan -> finding -> removal_request', async () => {
  const testEmail = `verify_cascade_${Date.now()}@exposureguard.test`;
  const [source] = await query("SELECT id FROM sources WHERE type = 'listing' LIMIT 1");
  if (!source) throw new Error('Need at least 1 seeded source for cascade test');

  const userRes = await query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Verify User', testEmail, 'fakehash', 'user']
  );
  const userId = userRes.insertId;

  await query(
    'INSERT INTO consents (user_id, consent_version, statement_text) VALUES (?, ?, ?)',
    [userId, '1.0', 'Test consent']
  );

  const idRes = await query(
    'INSERT INTO monitored_identifiers (user_id, type, value_hash, value_encrypted, value_masked, is_verified) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, 'phone', 'b'.repeat(64), 'iv:tag:ct', '+91 XXXXX XX099', 1]
  );
  const identifierId = idRes.insertId;

  const otpRes = await query(
    'INSERT INTO otp_codes (identifier_id, code_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))',
    [identifierId, 'c'.repeat(64)]
  );
  const otpId = otpRes.insertId;

  const scanRes = await query(
    'INSERT INTO scans (user_id, identifier_id, status) VALUES (?, ?, ?)',
    [userId, identifierId, 'completed']
  );
  const scanId = scanRes.insertId;

  const findingRes = await query(
    'INSERT INTO findings (scan_id, identifier_id, source_id, title, masked_snippet, removable) VALUES (?, ?, ?, ?, ?, ?)',
    [scanId, identifierId, source.id, 'Cascade test finding', '+91 XXXXX XX099', 1]
  );
  const findingId = findingRes.insertId;

  const reqRes = await query(
    'INSERT INTO removal_requests (user_id, finding_id, source_id, status) VALUES (?, ?, ?, ?)',
    [userId, findingId, source.id, 'pending']
  );
  const requestId = reqRes.insertId;

  // Delete the parent user row — every child table should cascade to 0 rows
  await query('DELETE FROM users WHERE id = ?', [userId]);

  const counts = {
    users: (await query('SELECT id FROM users WHERE id = ?', [userId])).length,
    consents: (await query('SELECT id FROM consents WHERE user_id = ?', [userId])).length,
    monitored_identifiers: (await query('SELECT id FROM monitored_identifiers WHERE id = ?', [identifierId])).length,
    otp_codes: (await query('SELECT id FROM otp_codes WHERE id = ?', [otpId])).length,
    scans: (await query('SELECT id FROM scans WHERE id = ?', [scanId])).length,
    findings: (await query('SELECT id FROM findings WHERE id = ?', [findingId])).length,
    removal_requests: (await query('SELECT id FROM removal_requests WHERE id = ?', [requestId])).length,
  };

  const leftovers = Object.entries(counts).filter(([, n]) => n !== 0);
  if (leftovers.length > 0) {
    throw new Error(`Leftover rows after user delete: ${JSON.stringify(Object.fromEntries(leftovers))}`);
  }

  pass('Full cascade delete verified: 0 rows remain in all 7 user-linked tables');
});

// ── Check 3: Unique constraints reject duplicates ────────────────────────────
await check('Unique constraints reject duplicate user email and duplicate identifier', async () => {
  const testEmail = `verify_unique_${Date.now()}@exposureguard.test`;
  let userId;
  try {
    const u = await query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      ['Unique Test', testEmail, 'fakehash']
    );
    userId = u.insertId;

    // Duplicate email should fail with ER_DUP_ENTRY
    let dupEmailRejected = false;
    try {
      await query(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        ['Unique Test 2', testEmail, 'fakehash']
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') dupEmailRejected = true;
      else throw err;
    }
    if (!dupEmailRejected) throw new Error('Duplicate user email was NOT rejected');

    // Duplicate (user_id, type, value_hash) identifier should fail
    const fakeHash = 'a'.repeat(64);
    await query(
      'INSERT INTO monitored_identifiers (user_id, type, value_hash, value_encrypted, value_masked) VALUES (?, ?, ?, ?, ?)',
      [userId, 'phone', fakeHash, 'iv:tag:ct', '+91 XXXXX XX001']
    );

    let dupIdRejected = false;
    try {
      await query(
        'INSERT INTO monitored_identifiers (user_id, type, value_hash, value_encrypted, value_masked) VALUES (?, ?, ?, ?, ?)',
        [userId, 'phone', fakeHash, 'iv:tag:ct', '+91 XXXXX XX001']
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') dupIdRejected = true;
      else throw err;
    }
    if (!dupIdRejected) throw new Error('Duplicate identifier was NOT rejected');

    pass('Unique constraints reject duplicate user email and duplicate identifier');
  } finally {
    if (userId) await query('DELETE FROM users WHERE id = ?', [userId]);
  }
});

// ── Check 4: withTransaction rolls back on error ─────────────────────────────
await check('withTransaction rolls back all changes if callback throws', async () => {
  const testEmail = `verify_tx_${Date.now()}@exposureguard.test`;
  try {
    await withTransaction(async (conn) => {
      await conn.execute(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        ['Tx Rollback', testEmail, 'fakehash']
      );
      throw new Error('Intentional rollback test');
    });
  } catch (err) {
    if (err.message !== 'Intentional rollback test') throw err;
  }
  const rows = await query('SELECT id FROM users WHERE email = ?', [testEmail]);
  if (rows.length !== 0) throw new Error('Transaction did not roll back inserted user');
  pass('withTransaction rolls back on error');
});

// ── Check 5: Seed creates 1 admin and matches sites.json counts, idempotent
await check('Seed creates 1 admin and all sites from sites.json & is idempotent', async () => {
  const sitesPath = path.resolve(__dirname, '../../../mock-sources/src/sites.json');
  const expectedSites = JSON.parse(await fs.readFile(sitesPath, 'utf8'));
  const expectedTotal = expectedSites.length;
  const expectedWithEmail = expectedSites.filter((s) => Boolean(s.contactEmail)).length;
  const expectedWithoutEmail = expectedSites.filter((s) => !s.contactEmail).length;

  await runSeeds();
  await runSeeds(); // running twice must not duplicate

  const admins = await query("SELECT id FROM users WHERE email = 'admin@exposureguard.test' AND role = 'admin'");
  if (admins.length !== 1) throw new Error(`Expected 1 admin user, found ${admins.length}`);

  const sources = await query("SELECT contact_email FROM sources WHERE type = 'listing'");
  if (sources.length !== expectedTotal) {
    throw new Error(`Expected ${expectedTotal} listing sources (from sites.json), found ${sources.length}`);
  }

  const withEmail = sources.filter((s) => s.contact_email !== null).length;
  const withoutEmail = sources.filter((s) => s.contact_email === null).length;
  if (withEmail !== expectedWithEmail || withoutEmail !== expectedWithoutEmail) {
    throw new Error(
      `Expected ${expectedWithEmail} with email and ${expectedWithoutEmail} without, got ${withEmail} and ${withoutEmail}`
    );
  }
  pass(`Seed idempotent: 1 admin, ${expectedTotal} listing sources (${expectedWithEmail} with email, ${expectedWithoutEmail} without)`);
});

// ── Check 5b: Seed preserves existing source edits (insert missing only) ──────
await check('Seed does NOT overwrite an existing source contact_email', async () => {
  const slug = 'city-directory';
  const [orig] = await query(
    "SELECT id, contact_email FROM sources WHERE type = 'listing' AND slug = ?",
    [slug]
  );
  if (!orig) throw new Error(`Missing seeded source ${slug}`);

  const editedEmail = 'edited-by-admin@citydirectory.test';
  try {
    await query('UPDATE sources SET contact_email = ? WHERE id = ?', [editedEmail, orig.id]);
    await runSeeds();
    const [after] = await query('SELECT contact_email FROM sources WHERE id = ?', [orig.id]);
    if (after.contact_email !== editedEmail) {
      throw new Error(`Expected contact_email to stay "${editedEmail}", got "${after.contact_email}"`);
    }
    pass('Seed preserves existing source contact_email (insert missing only)');
  } finally {
    await query('UPDATE sources SET contact_email = ? WHERE id = ?', [orig.contact_email, orig.id]);
  }
});

// ── Check 6: Migrate twice is a no-op ────────────────────────────────────────
await check('Running migrations twice is a no-op (0 new migrations)', async () => {
  const appliedCount = await runMigrations();
  if (appliedCount !== 0) {
    throw new Error(`Expected 0 newly applied migrations, got ${appliedCount}`);
  }
  pass('Migrate twice is a no-op (0 new migrations)');
});

// ── Check 7: Health endpoint shows db:true ───────────────────────────────────
await check('GET /api/v1/health reports db:true', async () => {
  const res = await fetch(`${API_BASE}/health`);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (body.success !== true || body.data?.status !== 'ok' || body.data?.db !== true) {
    throw new Error(`Expected {success:true, data:{status:"ok", db:true}}, got ${JSON.stringify(body)}`);
  }
  pass('GET /api/v1/health reports db:true');
});

await pool.end();

// ── Regression: Phase 0 checks ───────────────────────────────────────────────
console.log('\n━━━ Running Phase 0 Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase0.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 0 regression suite passed');
} catch {
  fail('Phase 0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 1 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
