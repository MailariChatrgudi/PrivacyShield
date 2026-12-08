// routes/removal.routes.js
// Routes for /api/v1/removal-requests (auth + consent on POST).

import { Router } from 'express';
import { body, query } from 'express-validator';
import * as removalController from '../controllers/removal.controller.js';
import { auth } from '../middleware/auth.js';
import { requireConsent } from '../middleware/requireConsent.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(auth);

router.get(
  '/',
  [
    query('status')
      .optional({ values: 'falsy' })
      .isIn(['pending', 'removed', 'not_removable'])
      .withMessage('Invalid status filter.'),
  ],
  validate,
  removalController.list
);

router.post(
  '/',
  requireConsent,
  [
    body('findingIds')
      .isArray({ min: 1 })
      .withMessage('Select at least one finding.'),
    body('findingIds.*')
      .isInt({ min: 1 })
      .withMessage('Each finding ID must be a positive integer.'),
  ],
  validate,
  removalController.create
);

export default router;
