// controllers/dashboard.controller.js
// HTTP handler for GET /api/v1/dashboard/summary.

import * as dashboardService from '../services/dashboard.service.js';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getSummary(req.user.id);
  success(res, data);
});
