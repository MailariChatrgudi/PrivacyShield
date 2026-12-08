// controllers/admin.controller.js
// HTTP handlers for /api/v1/admin routes.

import * as adminService from '../services/admin.service.js';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSources = asyncHandler(async (_req, res) => {
  const sources = await adminService.listSources();
  success(res, sources);
});

export const updateSource = asyncHandler(async (req, res) => {
  const source = await adminService.updateSource(Number(req.params.id), {
    contactEmail: req.body.contactEmail,
    isActive: req.body.isActive,
  });
  success(res, source);
});

export const toggleSourceActive = asyncHandler(async (req, res) => {
  const source = await adminService.setSourceActive(
    Number(req.params.id),
    Boolean(req.body.isActive)
  );
  success(res, source);
});

export const listRequests = asyncHandler(async (req, res) => {
  const status = req.query.status || undefined;
  const items = await adminService.listAllRequests(status);
  success(res, items);
});

export const updateRequestStatus = asyncHandler(async (req, res) => {
  const updated = await adminService.updateRequestStatus(Number(req.params.id), {
    status: req.body.status,
    note: req.body.note,
  });
  success(res, updated);
});
