// routes/consent.routes.js
// Routes for reading and accepting the current privacy consent statement.

import { Router } from 'express';
import { body } from 'express-validator';
import * as consentController from '../controllers/consent.controller.js';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/current', auth, consentController.getCurrent);

router.post(
  '/',
  auth,
  [
    body('version')
      .trim()
      .notEmpty()
      .withMessage('Consent version is required.'),
  ],
  validate,
  consentController.accept
);

export default router;
