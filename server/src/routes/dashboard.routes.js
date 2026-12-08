// routes/dashboard.routes.js
// Authenticated route for /api/v1/dashboard/summary.

import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { auth } from '../middleware/auth.js';

const router = Router();

router.get('/summary', auth, dashboardController.summary);

export default router;
