// middleware/requireRole.js
// Checks that the authenticated user holds one of the permitted roles.
// Must run AFTER auth middleware.

import { AppError } from './error.js';

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('UNAUTHENTICATED', 'Authentication is required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('FORBIDDEN', 'You do not have permission to access this resource.', 403));
    }
    return next();
  };
}
