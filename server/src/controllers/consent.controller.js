// controllers/consent.controller.js
// HTTP layer for privacy consent endpoints.

import * as consentService from '../services/consent.service.js';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCurrent = asyncHandler(async (req, res) => {
  const consent = await consentService.getCurrentConsent(req.user.id);
  success(res, consent);
});

export const accept = asyncHandler(async (req, res) => {
  const { version } = req.body;
  const result = await consentService.acceptConsent(req.user.id, version);
  success(res, result);
});
