// middleware/error.js
// Central error handler and the AppError class.
//
// AppError is a custom error subclass the app throws when it wants to send a
// specific HTTP status and stable error code (e.g. 401 UNAUTHENTICATED).
// Express recognises error-handling middleware by its 4-argument signature
// (err, req, res, next) and calls it automatically for any thrown / next(err).

import { error as sendError } from '../utils/response.js';

/** A known, intentional error with an HTTP status and stable code string. */
export class AppError extends Error {
  /**
   * @param {string} code   – stable string like 'NOT_FOUND' (see 06-API.md)
   * @param {string} message – human-readable description
   * @param {number} status  – HTTP status code
   */
  constructor(code, message, status = 500) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
}

/** Express error-handling middleware — MUST be the last app.use() call. */
export function errorHandler(err, req, res, _next) {
  // Known app error: use its code and status
  if (err instanceof AppError) {
    return sendError(res, err.code, err.message, err.status);
  }

  // Express-validator produces an array of validation errors; handle upstream
  // in the validate middleware instead, but catch accidental leaks here.

  // Unknown error: log it, return a generic 500
  console.error('[ExposureGuard] Unhandled error:', err);
  return sendError(res, 'INTERNAL', 'An unexpected error occurred.', 500);
}
