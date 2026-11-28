// routes/index.js
// Master router: mounts all sub-routers and defines the health endpoint.
// In later phases, additional routers are imported and mounted here.

import { Router } from 'express';
import { success } from '../utils/response.js';
import { AppError } from '../middleware/error.js';

const router = Router();

// ── Health ────────────────────────────────────────────────────────────────────
// GET /api/v1/health
// Returns the envelope with status "ok".
// db is false until Phase 1 wires up the MySQL pool.
router.get('/health', (_req, res) => {
  success(res, { status: 'ok', db: false });
});

// ── 404 fallback ──────────────────────────────────────────────────────────────
// Any /api/v1/... route that doesn't match above throws NOT_FOUND.
// Express catches it via the error handler.
router.use((_req, _res, next) => {
  next(new AppError('NOT_FOUND', 'Route not found.', 404));
});

export default router;
