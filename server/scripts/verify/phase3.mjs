// server/scripts/verify/phase3.mjs
//
// Phase 3 verification script (+ Phase 2, Phase 1, Phase 0 regression checks).
// Run with: npm run verify:phase3 (from server/ or root)
//
// REQUIRED SERVICES BEFORE RUNNING:
//   1. MySQL running with migrated & seeded `exposureguard` database
//   2. Server       – npm run dev --prefix server       (:5000)
//   3. Mock-sources – npm run dev --prefix mock-sources (:5001)
//   4. Client       – npm run dev --prefix client       (:5173, for regression)

import { execFileSync, spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';
import { env } from '../../src/config/env.js';
import { preflight } from './_preflight.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK = env.mockSourcesUrl;

await preflight({
  checkDb: true,
  serverUrl: `http://localhost:${env.port}`,
  mockUrl: MOCK,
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

console.log('\n━━━ ExposureGuard – Phase 3 Verification ━━━\n');

let sites = [];
const sitesJsonPath = path.resolve(__dirname, '../../../mock-sources/src/sites.json');
const expectedSites = JSON.parse(await fs.readFile(sitesJsonPath, 'utf8'));
const expectedTotal = expectedSites.length;
const expectedWithEmail = expectedSites.filter((s) => Boolean(s.contactEmail)).length;
const expectedWithoutEmail = expectedSites.filter((s) => !s.contactEmail).length;

const ORIGINAL_8_SLUGS = new Set([
  'city-directory',
  'job-board',
  'loan-leads',
  'property-list',
  'alumni-book',
  'classifieds',
  'contact-pages',
  'old-archive',
]);

// ── Check 1: /api/sites matches sites.json counts ────────────────────────────
await check(`GET /api/sites returns ${expectedTotal} sites (${expectedWithEmail} with email, ${expectedWithoutEmail} without)`, async () => {
  const res = await fetch(`${MOCK}/api/sites`);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  sites = await res.json();
  if (!Array.isArray(sites) || sites.length !== expectedTotal) {
    throw new Error(`Expected ${expectedTotal} sites, got ${sites?.length}`);
  }
  const withEmail = sites.filter((s) => Boolean(s.contactEmail));
  const withoutEmail = sites.filter((s) => s.contactEmail === null);
  if (withEmail.length !== expectedWithEmail || withoutEmail.length !== expectedWithoutEmail) {
    throw new Error(
      `Expected ${expectedWithEmail} emails and ${expectedWithoutEmail} nulls, got ${withEmail.length} and ${withoutEmail.length}`
    );
  }
  pass(`GET /api/sites returns ${expectedTotal} sites (${expectedWithEmail} contact emails, ${expectedWithoutEmail} null)`);
});

// ── Check 2: Each /site/:slug home page returns 200 HTML; unknown -> 404 ────
await check(`GET /site/:slug returns 200 HTML for all ${expectedTotal} sites and 404 for unknown slug`, async () => {
  for (const s of sites) {
    const res = await fetch(`${MOCK}/site/${s.slug}`);
    if (res.status !== 200) throw new Error(`/site/${s.slug} returned HTTP ${res.status}`);
    const html = await res.text();
    if (!html.includes(s.name)) throw new Error(`/site/${s.slug} HTML missing site name ${s.name}`);
  }
  const missing = await fetch(`${MOCK}/site/unknown-mock-site`);
  if (missing.status !== 404) throw new Error(`Expected 404 for unknown slug, got ${missing.status}`);
  pass(`All ${expectedTotal} /site/:slug home pages render HTML (200) and unknown slug returns 404`);
});

// ── Check 3: Demo Person A (9000000001) parsed with Cheerio ──────────────────
await check('Demo A (9000000001) returns .listing-card on 6 expected sites and .no-results on 2', async () => {
  const expectedHits = new Set([
    'city-directory',
    'job-board',
    'loan-leads',
    'property-list',
    'classifieds',
    'contact-pages',
  ]);

  for (const s of sites) {
    const res = await fetch(`${MOCK}/site/${s.slug}/directory?phone=9000000001`);
    if (res.status !== 200) throw new Error(`/site/${s.slug}/directory returned ${res.status}`);
    const html = await res.text();
    const $ = cheerio.load(html);
    const cards = $('.listing-card');

    if (expectedHits.has(s.slug)) {
      if (cards.length < 1) {
        throw new Error(`Expected >= 1 .listing-card on ${s.slug}, got ${cards.length}`);
      }
      const name = cards.first().find('.name').text().trim();
      const phone = cards.first().find('.phone').text().trim();
      const city = cards.first().find('.city').text().trim();
      if (!name || !phone.includes('9000000001') || !city) {
        throw new Error(`Incomplete .listing-card fields on ${s.slug}: ${name} | ${phone} | ${city}`);
      }
    } else {
      if (cards.length !== 0 || $('.no-results').length !== 1) {
        throw new Error(`Expected .no-results and 0 cards on ${s.slug}`);
      }
    }
  }
  pass('Cheerio parsed Demo A (9000000001): 6 hits, 2 .no-results');
});

// ── Check 4: Demo Person B (9000000002) & Demo Person C (9000000003) ─────────
await check('Demo B (9000000002) hits 1 site; Demo C (9000000003) returns .no-results everywhere', async () => {
  for (const s of sites) {
    const resB = await fetch(`${MOCK}/site/${s.slug}/directory?phone=9000000002`);
    const $b = cheerio.load(await resB.text());
    if (s.slug === 'city-directory') {
      if ($b('.listing-card').length !== 1) throw new Error('Expected 1 card for Demo B on city-directory');
    } else if ($b('.listing-card').length !== 0 || $b('.no-results').length !== 1) {
      throw new Error(`Expected .no-results for Demo B on ${s.slug}`);
    }

    const resC = await fetch(`${MOCK}/site/${s.slug}/directory?phone=9000000003`);
    const $c = cheerio.load(await resC.text());
    if ($c('.listing-card').length !== 0 || $c('.no-results').length !== 1) {
      throw new Error(`Expected .no-results for Demo C on ${s.slug}`);
    }
  }
  pass('Demo B (1 site) and Demo C (0 sites) behave as documented');
});

// ── Check 4b: Extra sites beyond the original 8 do not include Demo A/B/C ────
await check('Extra sites beyond original 8 exclude Demo A, B and C', async () => {
  const extraSites = sites.filter((s) => !ORIGINAL_8_SLUGS.has(s.slug));
  for (const s of extraSites) {
    for (const demoPhone of ['9000000001', '9000000002', '9000000003']) {
      const res = await fetch(`${MOCK}/site/${s.slug}/directory?phone=${demoPhone}`);
      if (res.status !== 200) throw new Error(`/site/${s.slug}/directory returned ${res.status}`);
      const $ = cheerio.load(await res.text());
      if ($('.listing-card').length !== 0 || $('.no-results').length !== 1) {
        throw new Error(`Demo phone ${demoPhone} must NOT appear on extra site ${s.slug}`);
      }
    }
  }
  const names = extraSites.map((s) => s.slug).join(', ') || 'none';
  pass(`Extra site(s) [${names}] exclude Demo A, B and C`);
});

// ── Check 5: Invalid phone -> 400; unknown slug -> 404 ───────────────────────
await check('Invalid phone returns 400 and unknown directory slug returns 404', async () => {
  const bad1 = await fetch(`${MOCK}/site/city-directory/directory?phone=12345`);
  if (bad1.status !== 400) throw new Error(`Expected 400 for short phone, got ${bad1.status}`);

  const bad2 = await fetch(`${MOCK}/site/city-directory/directory`);
  if (bad2.status !== 400) throw new Error(`Expected 400 for missing phone, got ${bad2.status}`);

  const notFound = await fetch(`${MOCK}/site/does-not-exist/directory?phone=9000000001`);
  if (notFound.status !== 404) throw new Error(`Expected 404 for unknown slug, got ${notFound.status}`);
  pass('Invalid phone (400) and unknown slug (404) validated');
});

// ── Check 6: Query-flag and env-var fail/slow modes ──────────────────────────
await check('Fail mode (?fail=1 & MOCK_FAIL_SLUG) returns 500; slow mode (?slow=1 & MOCK_SLOW_SLUG) delays ~2s', async () => {
  const failRes = await fetch(`${MOCK}/site/city-directory/directory?phone=9000000001&fail=1`);
  if (failRes.status !== 500) throw new Error(`Expected 500 on ?fail=1, got ${failRes.status}`);

  const t0 = Date.now();
  const slowRes = await fetch(`${MOCK}/site/city-directory/directory?phone=9000000001&slow=1`);
  const elapsed = Date.now() - t0;
  if (slowRes.status !== 200) throw new Error(`Expected 200 on ?slow=1, got ${slowRes.status}`);
  if (elapsed < 1900) throw new Error(`Expected >= 1900ms delay on ?slow=1, took ${elapsed}ms`);

  // Also test env-var modes on an isolated ephemeral port (5099)
  const mockEntry = path.resolve(__dirname, '../../../mock-sources/src/server.js');
  const child = spawn(process.execPath, [mockEntry], {
    env: {
      ...process.env,
      MOCK_PORT: '5099',
      MOCK_FAIL_SLUG: 'city-directory',
      MOCK_SLOW_SLUG: 'job-board',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    // Wait until :5099/health responds
    for (let i = 0; i < 20; i++) {
      try {
        const h = await fetch('http://localhost:5099/health');
        if (h.ok) break;
      } catch {
        await new Promise((r) => setTimeout(r, 150));
      }
    }

    const envFail = await fetch('http://localhost:5099/site/city-directory/directory?phone=9000000001');
    if (envFail.status !== 500) throw new Error(`Expected 500 for MOCK_FAIL_SLUG, got ${envFail.status}`);

    const t1 = Date.now();
    const envSlow = await fetch('http://localhost:5099/site/job-board/directory?phone=9000000001');
    const envElapsed = Date.now() - t1;
    if (envSlow.status !== 200 || envElapsed < 1900) {
      throw new Error(`MOCK_SLOW_SLUG failed: status=${envSlow.status}, elapsed=${envElapsed}ms`);
    }
  } finally {
    child.kill();
  }

  pass(`Fail (500) & slow (${elapsed}ms) modes verified for both query params and env vars`);
});

// ── Regression: Phase 2 (which runs Phase 1 + Phase 0) ───────────────────────
console.log('\n━━━ Running Phase 2 (+ Phase 1 + Phase 0) Regression Checks ━━━');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'phase2.mjs')], {
    stdio: 'inherit',
  });
  pass('Phase 2 + Phase 1 + Phase 0 regression suite passed');
} catch {
  fail('Phase 2 + Phase 1 + Phase 0 regression suite failed', 'See output above');
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n━━━ Phase 3 Results: ${passed} passed, ${failed} failed ━━━\n`);
if (failed > 0) {
  process.exit(1);
}
