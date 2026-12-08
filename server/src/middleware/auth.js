// middleware/auth.js
// Verifies the JWT Bearer token from the Authorization header.
// Attaches req.user = { id, role } on success; returns 401 UNAUTHENTICATED otherwise.

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './error.js';

export function auth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('UNAUTHENTICATED', 'Authentication token is required.', 401));
  }

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.user = { id: Number(payload.sub), role: payload.role };
    return next();
  } catch {
    return next(new AppError('UNAUTHENTICATED', 'Invalid or expired authentication token.', 401));
  }
}
