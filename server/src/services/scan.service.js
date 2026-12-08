// services/scan.service.js
// Orchestrates scans for verified identifiers (email breach branch + phone listing branch).

import * as identifierRepo from '../repositories/identifier.repo.js';
import * as scanRepo from '../repositories/scan.repo.js';
import * as sourceRepo from '../repositories/source.repo.js';
import * as findingRepo from '../repositories/finding.repo.js';
import * as breachService from './breach.service.js';
import * as listingScanService from './listingScan.service.js';
import { AppError } from '../middleware/error.js';

/** Start a scan for one verified identifier owned by the user. */
export async function runScan(userId, identifierId) {
  const identifier = await identifierRepo.findSecretByIdForUser(identifierId, userId);
  if (!identifier) {
    throw new AppError('NOT_FOUND', 'Identifier not found.', 404);
  }
  if (!identifier.is_verified) {
    throw new AppError('NOT_VERIFIED', 'Verify this identifier before running a scan.', 403);
  }

  const alreadyRunning = await scanRepo.findRunningForIdentifier(identifier.id);
  if (alreadyRunning) {
    throw new AppError('CONFLICT', 'A scan is already running for this identifier.', 409);
  }

  const scan = await scanRepo.create({ userId, identifierId: identifier.id });

  try {
    if (identifier.type === 'phone') {
      const result = await listingScanService.scanPhoneListings(identifier);

      for (const hit of result.hits) {
        await findingRepo.create({
          scanId: scan.id,
          identifierId: identifier.id,
          sourceId: hit.sourceId,
          title: hit.title,
          maskedSnippet: hit.maskedSnippet,
          detailsJson: hit.detailsJson,
          removable: hit.removable,
        });
      }

      await scanRepo.complete(scan.id, {
        status: result.status,
        errorMessage: result.errorMessage,
      });

      return {
        id: scan.id,
        identifierId: identifier.id,
        status: result.status,
        errorMessage: result.errorMessage,
        findingsCount: result.hits.length,
        failedSources: result.failedSources,
      };
    }

    // Email breach branch
    const result = await breachService.lookupEmailBreaches(
      identifier.value_hash,
      identifier.value_encrypted
    );

    for (const breachName of result.breaches) {
      const source = await sourceRepo.findOrCreateBreachSource(breachName);
      await findingRepo.create({
        scanId: scan.id,
        identifierId: identifier.id,
        sourceId: source.id,
        title: `Breach: ${breachName}`,
        maskedSnippet: identifier.value_masked,
        detailsJson: { breachName, fromCache: result.fromCache },
        removable: Boolean(source.contact_email),
      });
    }

    await scanRepo.complete(scan.id, { status: 'completed' });
    return {
      id: scan.id,
      identifierId: identifier.id,
      status: 'completed',
      fromCache: result.fromCache,
      findingsCount: result.breaches.length,
    };
  } catch (err) {
    await scanRepo.complete(scan.id, {
      status: 'failed',
      errorMessage: String(err.message || 'Scan failed').slice(0, 250),
    });
    throw err;
  }
}

/** List all scans belonging to the user. */
export async function listScans(userId) {
  const rows = await scanRepo.listByUser(userId);
  return rows.map((r) => ({
    id: r.id,
    identifierId: r.identifier_id,
    identifierType: r.identifier_type,
    maskedIdentifier: r.identifier_masked,
    status: r.status,
    errorMessage: r.error_message,
    findingsCount: Number(r.findings_count),
    startedAt: r.started_at,
    finishedAt: r.finished_at,
  }));
}

/** Get a single scan and its masked findings for the user. */
export async function getScanDetails(userId, scanId) {
  const scan = await scanRepo.findByIdForUser(scanId, userId);
  if (!scan) {
    throw new AppError('NOT_FOUND', 'Scan not found.', 404);
  }
  const findings = await findingRepo.listByScan(scan.id);
  return {
    id: scan.id,
    identifierId: scan.identifier_id,
    identifierType: scan.identifier_type,
    maskedIdentifier: scan.identifier_masked,
    status: scan.status,
    errorMessage: scan.error_message,
    startedAt: scan.started_at,
    finishedAt: scan.finished_at,
    findings: findings.map((f) => ({
      id: f.id,
      source: f.source_name,
      type: f.source_type,
      title: f.title,
      maskedSnippet: f.masked_snippet,
      removable: Boolean(f.removable),
      detectedAt: f.detected_at,
      requestId: f.request_id || null,
      requestStatus: f.request_status || null,
    })),
  };
}
