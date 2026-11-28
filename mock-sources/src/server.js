// mock-sources/src/server.js
// Phase 0: minimal Express app with a /health endpoint only.
// The 8 fake listing sites are added in Phase 3.

import express from 'express';

const app = express();
const PORT = process.env.MOCK_PORT || 5001;

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'mock-sources', phase: 0 });
});

// ── 404 for everything else ───────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`[mock-sources] Running on http://localhost:${PORT}`);
});
