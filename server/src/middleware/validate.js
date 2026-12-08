// middleware/validate.js
// Runs after express-validator rule chains.
// Returns 400 VALIDATION_ERROR with field-level details if any check failed.

import { validationResult } from 'express-validator';
import { error as sendError } from '../utils/response.js';

export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array({ onlyFirstError: true }).map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return sendError(res, 'VALIDATION_ERROR', 'Validation failed.', 400, details);
}
