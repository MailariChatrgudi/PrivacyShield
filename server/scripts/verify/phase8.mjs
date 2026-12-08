// server/scripts/verify/phase8.mjs
//
// Phase 8 verification script (+ Phase 7..0 regression checks).
// Run with: npm run verify:phase8 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001)
//   4. Client       – npm run dev --prefix client       (:5173)

import fs from 'fs/promises';
import { execFileSync, spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../src/config/env.js';
import { preflight } from './_preflight.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.resolve(__dirname, '../../../client');
const PUBLIC_DIR = path.join(CLIENT_DIR, 'src/pages/public');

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

console.log('\n━━━ ExposureGuard – Phase 8 Verification ━━━\n');

// ── Check 1: Built dist exists with lazy 3D chunk ────────────────────────────
await check('Client production build exists with lazy NetworkOrb 3D chunk', async () => {
  const distAssets = await fs.readdir(path.join(CLIENT_DIR, 'dist/assets'));
  const orbChunk = distAssets.find((f) => f.startsWith('NetworkOrb-') && f.endsWith('.js'));
  if (!orbChunk) throw new Error('Missing lazy NetworkOrb-*.js chunk in client/dist/assets');
  const html = await fs.readFile(path.join(CLIENT_DIR, 'dist/index.html'), 'utf8');
  if (!html.includes('<title>')) throw new Error('Missing <title> tag in dist/index.html');
  pass(`Production build verified (lazy chunk: ${orbChunk})`);
});

// ── Check 2: Public pages each define <h1>, honest copy, and no unmasked PII ─
await check('All 6 public page components have <h1>, robots meta logic, and no unmasked PII', async () => {
  const pages = ['Home.jsx', 'Problem.jsx', 'Solution.jsx', 'HowItWorks.jsx', 'Privacy.jsx', 'About.jsx'];
  for (const file of pages) {
    const src = await fs.readFile(path.join(PUBLIC_DIR, file), 'utf8');
    if (!src.includes('<h1') && !src.includes('as="h1"')) {
      throw new Error(`${file} is missing an <h1> heading`);
    }
    if (/\b[6-9]\d{9}\b/.test(src) || /@gmail\.com/i.test(src)) {
      throw new Error(`${file} contains unmasked phone/email string`);
    }
  }
  const layoutSrc = await fs.readFile(path.join(PUBLIC_DIR, 'PublicLayout.jsx'), 'utf8');
  if (!layoutSrc.includes('meta[name="robots"]')) {
    throw new Error('PublicLayout.jsx missing robots meta tag check');
  }
  pass('All 6 public page modules define <h1>, robots meta, and zero unmasked PII');
});

// ── Check 3: Built vite preview responds 200 on all 7 public routes ──────────
await check('Built vite preview serves HTTP 200 + <title> on all 7 public routes', async () => {
  const preview = spawn(
    process.platform === 'win32' ? 'cmd.exe' : 'npx',
    process.platform === 'win32'
      ? ['/c', 'npx', 'vite', 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort']
      : ['vite', 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'],
    { cwd: CLIENT_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
  );

  try {
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch('http://127.0.0.1:4174/');
        if (r.ok) break;
      } catch {
        await new Promise((r) => setTimeout(r, 150));
      }
    }

    const routes = ['/', '/problem', '/solution', '/how-it-works', '/privacy', '/about', '/start'];
    for (const route of routes) {
      const res = await fetch(`http://127.0.0.1:4174${route}`);
      if (res.status !== 200) throw new Error(`${route} returned HTTP ${res.status}`);
      const html = await res.text();
      if (!html.includes('<title>ExposureGuard</title>')) {
        throw new Error(`${route} missing <title>`);
      }
    }
    pass('All 7 public routes served HTTP 200 on built vite preview');
  } finally {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/PID', String(preview.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      preview.kill();
    }
  }
});

// ── Regression: Phase 7 (runs 6..0) ──────────────────────────────────────────
console.log('\n━━━ Running Phase 7 (+ 6..0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase7.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 7..0 regression suite passed');
} catch {
  fail('Phase 7..0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 8 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
