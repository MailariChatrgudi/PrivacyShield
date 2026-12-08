// services/auth.service.js
// Handles registration, login, JWT signing, and current-user lookup.
// Never returns password_hash to callers.

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as userRepo from '../repositories/user.repo.js';
import { hasCurrentConsent } from './consent.service.js';
import { AppError } from '../middleware/error.js';

const BCRYPT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function toPublicUser(row, hasConsent) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    hasConsent,
  };
}

/** Register a new user, hash password with bcrypt, and issue a JWT. */
export async function register({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await userRepo.findByEmailWithPassword(normalizedEmail);
  if (existing) {
    throw new AppError('CONFLICT', 'An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const created = await userRepo.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });
    const token = signToken(created);
    return { user: toPublicUser(created, false), token };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError('CONFLICT', 'An account with this email already exists.', 409);
    }
    throw err;
  }
}

/** Authenticate an existing user with email + password and issue a JWT. */
export async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const userRow = await userRepo.findByEmailWithPassword(normalizedEmail);
  if (!userRow) {
    throw new AppError('UNAUTHENTICATED', 'Invalid email or password.', 401);
  }

  const valid = await bcrypt.compare(password, userRow.password_hash);
  if (!valid) {
    throw new AppError('UNAUTHENTICATED', 'Invalid email or password.', 401);
  }

  const consentOk = await hasCurrentConsent(userRow.id);
  const token = signToken(userRow);
  return { user: toPublicUser(userRow, consentOk), token };
}

/** Load the authenticated user's safe profile and current consent flag. */
export async function getMe(userId) {
  const userRow = await userRepo.findById(userId);
  if (!userRow) {
    throw new AppError('UNAUTHENTICATED', 'User account no longer exists.', 401);
  }
  const consentOk = await hasCurrentConsent(userRow.id);
  return toPublicUser(userRow, consentOk);
}
