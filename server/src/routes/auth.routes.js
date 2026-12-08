// routes/auth.routes.js
// Validation + rate limiting + controller wiring for /api/v1/auth.

import { Router } from 'express';
import { body } from 'express-validator';
import * as authController from '../controllers/auth.controller.js';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
    body('password')
      .isString()
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  authController.register
);

router.post(
  '/login',
  loginLimiter,
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
    body('password')
      .isString()
      .notEmpty()
      .withMessage('Password is required.'),
  ],
  validate,
  authController.login
);

router.get('/me', auth, authController.me);

export default router;
