// services/otp.service.js
// Simulated OTP verification for phone identifiers.
// Stores only the HMAC-SHA256 hash of the 6-digit code with a 5-minute TTL and max 5 attempts.

import crypto from 'crypto';
import { env } from '../config/env.js';
import { withTransaction } from '../config/db.js';
import * as identifierRepo from '../repositories/identifier.repo.js';
import * as otpRepo from '../repositories/otp.repo.js';
import { hmacHash } from '../utils/hash.js';
import { AppError } from '../middleware/error.js';

const MAX_ATTEMPTS = 5;

/** Generate and store a simulated 6-digit OTP for a phone identifier. */
export async function sendOtp(userId, identifierId) {
  const identifier = await identifierRepo.findByIdForUser(identifierId, userId);
  if (!identifier) {
    throw new AppError('NOT_FOUND', 'Identifier not found.', 404);
  }
  if (identifier.type !== 'phone') {
    throw new AppError('VALIDATION_ERROR', 'OTP verification is only needed for phone numbers.', 400);
  }
  if (identifier.is_verified) {
    throw new AppError('VALIDATION_ERROR', 'This phone number is already verified.', 400);
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hmacHash(code);
  const expiresAt = new Date(Date.now() + env.otpTtlMinutes * 60 * 1000);

  await otpRepo.invalidateUnused(identifierId);
  await otpRepo.create({ identifierId, codeHash, expiresAt });

  if (env.nodeEnv === 'development') {
    // Log only the masked phone alongside the simulated OTP — never log the raw number
    console.log(`[OTP] Simulated code for ${identifier.value_masked}: ${code}`);
    return { sent: true, expiresInMinutes: env.otpTtlMinutes, devOtp: code };
  }

  // Production SMS gateway call (e.g. MSG91 / Twilio) is out of scope for MVP.
  return { sent: true, expiresInMinutes: env.otpTtlMinutes };
}

/** Verify a submitted 6-digit OTP code against the latest active code hash. */
export async function verifyOtp(userId, identifierId, submittedCode) {
  const identifier = await identifierRepo.findByIdForUser(identifierId, userId);
  if (!identifier) {
    throw new AppError('NOT_FOUND', 'Identifier not found.', 404);
  }
  if (identifier.is_verified) {
    return { verified: true };
  }

  const otp = await otpRepo.findLatestActive(identifierId);
  if (!otp) {
    throw new AppError('OTP_INVALID', 'No active OTP found. Please request a new code.', 400);
  }

  if (otp.attempts >= MAX_ATTEMPTS) {
    throw new AppError(
      'RATE_LIMITED',
      'Maximum verification attempts exceeded. Please request a new OTP.',
      429
    );
  }

  if (new Date(otp.expires_at).getTime() <= Date.now()) {
    throw new AppError('OTP_EXPIRED', 'This OTP has expired. Please request a new code.', 400);
  }

  const submittedHash = hmacHash(String(submittedCode).trim());
  const match = crypto.timingSafeEqual(
    Buffer.from(submittedHash, 'hex'),
    Buffer.from(otp.code_hash, 'hex')
  );

  if (!match) {
    await otpRepo.incrementAttempts(otp.id);
    throw new AppError('OTP_INVALID', 'Incorrect OTP code.', 400);
  }

  await withTransaction(async (conn) => {
    await conn.execute('UPDATE otp_codes SET used_at = NOW() WHERE id = ?', [otp.id]);
    await conn.execute(
      'UPDATE monitored_identifiers SET is_verified = 1, verified_at = NOW() WHERE id = ?',
      [identifierId]
    );
  });

  return { verified: true };
}
