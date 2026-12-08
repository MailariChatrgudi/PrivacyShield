// middleware/requireConsent.js
// Blocks access unless the authenticated user has accepted the current consent version.
// Must run AFTER auth middleware.

import { hasCurrentConsent } from '../services/consent.service.js';
import { AppError } from './error.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireConsent = asyncHandler(async (req, _res, next) => {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 'Authentication is required.', 401);
  }
  const accepted = await hasCurrentConsent(req.user.id);
  if (!accepted) {
    throw new AppError(
      'CONSENT_REQUIRED',
      'You must accept the privacy consent before performing this action.',
      403
    );
  }
  next();
});
