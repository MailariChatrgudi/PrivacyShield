// server/scripts/verify/phase0.mjs
//
// Phase 0 verification script.
// Run with: npm run verify:phase0 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. Server  – npm run dev --prefix server   (or in another terminal: cd server && node src/server.js)
//   2. Mock-sources – npm run dev --prefix mock-sources
//   3. Client  – npm run dev --prefix client
//
// The script uses the built-in Node fetch (Node 18+). No extra libraries needed.

import { preflight } from './_preflight.mjs';

const SERVER   = 'http://localhost:5000';
const MOCK     = 'http://localhost:5001';
const CLIENT   = 'http://localhost:5173';
const API_BASE = `${SERVER}/api/v1`;

await preflight({ checkDb: false, serverUrl: SERVER, mockUrl: MOCK, clientUrl: CLIENT });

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
    fail(label, err.message || String(err));
  }
}

console.log('\n━━━ ExposureGuard – Phase 0 Verification ━━━\n');
console.log('NOTE: server (:5000), mock-sources (:5001) and client (:5173) must be running.\n');

// ── Check 1: Server health endpoint ──────────────────────────────────────────
await check('Server /api/v1/health returns 200 with correct envelope', async () => {
  const res = await fetch(`${API_BASE}/health`);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (body.success !== true) throw new Error(`Expected success:true, got ${JSON.stringify(body)}`);
  if (body.data?.status !== 'ok') throw new Error(`Expected data.status:"ok", got ${JSON.stringify(body.data)}`);
  pass('Server /api/v1/health returns 200 with correct envelope');
});

// ── Check 2: Health has db field (false is fine until Phase 1) ────────────────
await check('Health response has db field', async () => {
  const res = await fetch(`${API_BASE}/health`);
  const body = await res.json();
  if (!('db' in body.data)) throw new Error('Missing db field in health data');
  pass(`Health response has db field (db=${body.data.db})`);
});

// ── Check 3: Mock-sources health ─────────────────────────────────────────────
await check('Mock-sources /health returns 200 with ok:true', async () => {
  const res = await fetch(`${MOCK}/health`);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (body.ok !== true) throw new Error(`Expected ok:true, got ${JSON.stringify(body)}`);
  pass('Mock-sources /health returns 200 with ok:true');
});

// ── Check 4: Client dev server responds ──────────────────────────────────────
await check('Client dev server responds on :5173 (HTTP 200)', async () => {
  const res = await fetch(CLIENT);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  pass('Client dev server responds on :5173 (HTTP 200)');
});

// ── Check 5: Unknown route returns 404 NOT_FOUND envelope ────────────────────
await check('Unknown API route returns 404 with NOT_FOUND code', async () => {
  const res = await fetch(`${API_BASE}/this-route-does-not-exist`);
  if (res.status !== 404) throw new Error(`Expected 404, got ${res.status}`);
  const body = await res.json();
  if (body.success !== false) throw new Error('Expected success:false');
  if (body.error?.code !== 'NOT_FOUND') throw new Error(`Expected code:"NOT_FOUND", got "${body.error?.code}"`);
  pass('Unknown API route returns 404 with NOT_FOUND code');
});

// ── Check 6: env.js rejects a missing required variable ──────────────────────
// We test this by spawning a child process with no .env loaded and empty env.
await check('Server exits with code 1 and clear message when PORT is missing', async () => {
  const { spawn } = await import('child_process');
  const os = await import('os');
  const path = await import('path');
  const { fileURLToPath } = await import('url');
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const envScript = path.resolve(__dirname, '../../src/config/env.js');

  const result = await new Promise((resolve) => {
    // Run env.js from tmpdir so dotenv/config does not pick up server/.env
    const child = spawn(
      process.execPath,
      [envScript],
      {
        cwd: os.tmpdir(),
        env: { NODE_ENV: 'test' },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    let stderr = '';
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.stdout.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => resolve({ code, stderr }));
  });
  if (result.code !== 1) throw new Error(`Expected exit code 1, got ${result.code}`);
  if (!result.stderr.includes('Missing required')) {
    throw new Error(`Expected "Missing required" in output. Got: ${result.stderr.slice(0, 200)}`);
  }
  pass('Server exits with code 1 and clear message when env vars are missing');
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
