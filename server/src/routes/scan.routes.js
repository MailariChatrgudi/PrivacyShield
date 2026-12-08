// routes/scan.routes.js
// Routes for /api/v1/scans (protected by auth, plus requireConsent on POST).

import { Router } from 'express';
import { body, param } from 'express-validator';
import * as scanController from '../controllers/scan.controller.js';
import { auth } from '../middleware/auth.js';
import { requireConsent } from '../middleware/requireConsent.js';
import { validate } from '../middleware/validate.js';
import { scanLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(auth);

router.get('/', scanController.list);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid scan ID.')],
  validate,
  scanController.getOne
);

router.post(
  '/',
  requireConsent,
  scanLimiter,
  [
    body('identifierId')
      .isInt({ min: 1 })
      .withMessage('Valid identifierId is required.'),
  ],
  validate,
  scanController.create
);

export default router;
