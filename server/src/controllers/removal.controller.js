// controllers/removal.controller.js
// HTTP handlers for /api/v1/removal-requests.

import * as removalService from '../services/removal.service.js';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const created = await removalService.authoriseRemoval(req.user.id, req.body.findingIds);
  success(res, created, 201);
});

export const list = asyncHandler(async (req, res) => {
  const status = req.query.status || undefined;
  const items = await removalService.listUserRequests(req.user.id, status);
  success(res, items);
});
