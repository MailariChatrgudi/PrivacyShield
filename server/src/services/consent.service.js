// services/consent.service.js
// Business rules for versioned privacy consent.

import { env } from '../config/env.js';
import { CONSENT_STATEMENT } from '../config/consent.js';
import * as consentRepo from '../repositories/consent.repo.js';
import { AppError } from '../middleware/error.js';

/** Check whether the user has accepted the current consent version. */
export async function hasCurrentConsent(userId) {
  const row = await consentRepo.findByUserAndVersion(userId, env.consentVersion);
  return Boolean(row);
}

/** Return current consent statement, version, and whether this user accepted it. */
export async function getCurrentConsent(userId) {
  const row = await consentRepo.findByUserAndVersion(userId, env.consentVersion);
  return {
    version: env.consentVersion,
    statement: CONSENT_STATEMENT,
    accepted: Boolean(row),
    agreedAt: row ? row.agreed_at : null,
  };
}

/** Record user acceptance for the current consent version. */
export async function acceptConsent(userId, version) {
  if (String(version) !== String(env.consentVersion)) {
    throw new AppError(
      'VALIDATION_ERROR',
      `Consent version must match current version (${env.consentVersion}).`,
      400
    );
  }
  const row = await consentRepo.create({
    userId,
    version: env.consentVersion,
    statementText: CONSENT_STATEMENT,
  });
  return {
    accepted: true,
    version: row.consent_version,
    agreedAt: row.agreed_at,
  };
}
