// routes/index.js
// Master router: mounts all sub-routers and defines the health endpoint.

import { Router } from 'express';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/error.js';
import { pingDb } from '../config/db.js';
import authRoutes from './auth.routes.js';
import consentRoutes from './consent.routes.js';
import identifierRoutes from './identifier.routes.js';
import scanRoutes from './scan.routes.js';
import removalRoutes from './removal.routes.js';
import adminRoutes from './admin.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import webhookRoutes from './webhook.routes.js';

const router = Router();

// ── Health ────────────────────────────────────────────────────────────────────
router.get('/health', asyncHandler(async (_req, res) => {
  const db = await pingDb();
  success(res, { status: 'ok', db });
}));

// ── Feature routers ───────────────────────────────────────────────────────────
router.use('/auth', authRoutes);
router.use('/consent', consentRoutes);
router.use('/identifiers', identifierRoutes);
router.use('/scans', scanRoutes);
router.use('/removal-requests', removalRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/admin', adminRoutes);
router.use('/webhooks', webhookRoutes);

// ── 404 fallback ──────────────────────────────────────────────────────────────
router.use((_req, _res, next) => {
  next(new AppError('NOT_FOUND', 'Route not found.', 404));
});

export default router;
