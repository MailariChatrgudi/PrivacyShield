// routes/admin.routes.js
// Admin-only routes for managing source contact emails / active flags and updating request statuses.

import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as adminController from '../controllers/admin.controller.js';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(auth, requireRole('admin'));

router.get('/ping', (req, res) => {
  res.json({ success: true, data: { ok: true, role: req.user.role } });
});

router.get('/sources', adminController.listSources);

router.put(
  '/sources/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid source ID.'),
    body('contactEmail')
      .optional({ nullable: true })
      .custom((val) => {
        if (val === null || val === '') return true;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim())) {
          throw new Error('Enter a valid contact email or leave empty.');
        }
        return true;
      }),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean.'),
  ],
  validate,
  adminController.updateSource
);

router.patch(
  '/sources/:id/active',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid source ID.'),
    body('isActive').isBoolean().withMessage('isActive must be boolean.'),
  ],
  validate,
  adminController.toggleSourceActive
);

router.get(
  '/removal-requests',
  [
    query('status')
      .optional({ values: 'falsy' })
      .isIn(['pending', 'removed', 'not_removable'])
      .withMessage('Invalid status filter.'),
  ],
  validate,
  adminController.listRequests
);

router.patch(
  '/removal-requests/:id/status',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid request ID.'),
    body('status')
      .isIn(['pending', 'removed', 'not_removable'])
      .withMessage('Status must be pending, removed, or not_removable.'),
    body('note').optional({ nullable: true }).isString().isLength({ max: 255 }),
  ],
  validate,
  adminController.updateRequestStatus
);

export default router;
