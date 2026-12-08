// controllers/identifier.controller.js
// HTTP handlers for monitored identifiers and simulated OTP endpoints.

import * as identifierService from '../services/identifier.service.js';
import * as otpService from '../services/otp.service.js';
import { success } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const items = await identifierService.listIdentifiers(req.user.id);
  success(res, items);
});

export const create = asyncHandler(async (req, res) => {
  const { type, value } = req.body;
  const item = await identifierService.addIdentifier(req.user.id, { type, value });
  success(res, item, 201);
});

export const remove = asyncHandler(async (req, res) => {
  const result = await identifierService.deleteIdentifier(req.user.id, Number(req.params.id));
  success(res, result);
});

export const sendOtp = asyncHandler(async (req, res) => {
  const result = await otpService.sendOtp(req.user.id, Number(req.params.id));
  success(res, result);
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const result = await otpService.verifyOtp(req.user.id, Number(req.params.id), req.body.code);
  success(res, result);
});
