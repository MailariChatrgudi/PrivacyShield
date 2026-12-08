// controllers/scan.controller.js
// HTTP handlers for /api/v1/scans.

import * as scanService from '../services/scan.service.js';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const result = await scanService.runScan(req.user.id, Number(req.body.identifierId));
  success(res, result, 201);
});

export const list = asyncHandler(async (req, res) => {
  const scans = await scanService.listScans(req.user.id);
  success(res, scans);
});

export const getOne = asyncHandler(async (req, res) => {
  const scan = await scanService.getScanDetails(req.user.id, Number(req.params.id));
  success(res, scan);
});
