// routes/identifier.routes.js
// Routes for /api/v1/identifiers (protected by auth, and requireConsent on POST).

import { Router } from 'express';
import { body, param } from 'express-validator';
import * as identifierController from '../controllers/identifier.controller.js';
import { auth } from '../middleware/auth.js';
import { requireConsent } from '../middleware/requireConsent.js';
import { validate } from '../middleware/validate.js';
import { otpLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(auth);

router.get('/', identifierController.list);

router.post(
  '/',
  requireConsent,
  [
    body('type')
      .isIn(['phone', 'email'])
      .withMessage('Type must be either "phone" or "email".'),
    body('value')
      .trim()
      .notEmpty()
      .withMessage('Identifier value is required.'),
  ],
  validate,
  identifierController.create
);

router.delete(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid identifier ID.')],
  validate,
  identifierController.remove
);

router.post(
  '/:id/otp/send',
  otpLimiter,
  [param('id').isInt({ min: 1 }).withMessage('Invalid identifier ID.')],
  validate,
  identifierController.sendOtp
);

router.post(
  '/:id/otp/verify',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid identifier ID.'),
    body('code')
      .trim()
      .matches(/^\d{6}$/)
      .withMessage('OTP must be a 6-digit code.'),
  ],
  validate,
  identifierController.verifyOtp
);

export default router;
