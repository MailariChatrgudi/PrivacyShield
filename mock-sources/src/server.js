// mock-sources/src/server.js
// Simulates mock public listing websites on :5001 so phone scanning is safe,
// legal, repeatable, and uses real HTML parsing (Cheerio) on the server.
//
// Test flags supported on /site/:slug/directory:
//   ?fail=1  or MOCK_FAIL_SLUG=<slug> -> returns HTTP 500
//   ?slow=1  or MOCK_SLOW_SLUG=<slug> -> waits 2000ms before responding

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { renderSiteHome, renderDirectory, renderNotFound } from './render.js';
import { createPartnerRouter, getRuntimePeople } from './partner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sites = JSON.parse(fs.readFileSync(path.join(__dirname, 'sites.json'), 'utf8'));

const siteMap = new Map(sites.map((s) => [s.slug, s]));
const app = express();
const PORT = process.env.MOCK_PORT || 5001;

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'mock-sources', siteCount: sites.length });
});

// ── JSON site list (used by verification & demos) ─────────────────────────────
app.get('/api/sites', (_req, res) => {
  res.json(
    sites.map(({ slug, name, contactEmail, category, tagline }) => ({
      slug,
      name,
      contactEmail,
      category,
      tagline,
    }))
  );
});

// ── Styled fake website home ──────────────────────────────────────────────────
app.get('/site/:slug', (req, res) => {
  const site = siteMap.get(req.params.slug);
  if (!site) {
    return res.status(404).send(renderNotFound(req.params.slug, sites));
  }
  const count = getRuntimePeople().filter((p) => p.sites.includes(site.slug)).length;
  return res.type('html').send(renderSiteHome(site, count, sites));
});

// ── HTML directory search endpoint ────────────────────────────────────────────
app.get('/site/:slug/directory', async (req, res) => {
  const { slug } = req.params;
  const site = siteMap.get(slug);
  if (!site) {
    return res.status(404).send(renderNotFound(slug, sites));
  }

  // Simulate upstream outage when ?fail=1 or MOCK_FAIL_SLUG matches
  if (req.query.fail === '1' || (process.env.MOCK_FAIL_SLUG && process.env.MOCK_FAIL_SLUG === slug)) {
    return res.status(500).send('<h1>500 Upstream Mock Site Error</h1>');
  }

  // Validate phone query parameter (must be exactly 10 digits)
  const phone = String(req.query.phone || '').trim();
  if (!/^\d{10}$/.test(phone)) {
    return res
      .status(400)
      .type('html')
      .send('<h1>400 Invalid phone parameter</h1><p>Expected 10 digits (?phone=9000000001).</p>');
  }

  // Simulate slow upstream response when ?slow=1 or MOCK_SLOW_SLUG matches
  if (req.query.slow === '1' || (process.env.MOCK_SLOW_SLUG && process.env.MOCK_SLOW_SLUG === slug)) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  const matches = getRuntimePeople().filter(
    (person) => person.phone === phone && person.sites.includes(slug)
  );

  return res.type('html').send(renderDirectory(site, phone, matches, sites));
});

// ── Partner Privacy Console (LoanLeadsHub webhook simulation) ─────────────────
app.use('/partner', createPartnerRouter());

// ── 404 fallback ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`[mock-sources] Running on http://localhost:${PORT} (${sites.length} mock sites)`);
});
