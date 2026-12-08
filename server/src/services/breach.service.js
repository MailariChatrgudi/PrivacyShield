// services/breach.service.js
// Checks MySQL `breach_cache` first; only calls XposedOrNot on cache miss or expiry.
// Response format verified against docs/samples/xon-sample.json:
//   { breaches: [["Epik", "Zomato", ...]], email: "...", status: "success" }

import axios from 'axios';
import { env } from '../config/env.js';
import * as breachCacheRepo from '../repositories/breachCache.repo.js';
import { decrypt } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';

let lastUpstreamCallAt = 0;

/** Enforce at most 1 upstream call per second (06-API.md). */
async function throttleUpstream() {
  const now = Date.now();
  const elapsed = now - lastUpstreamCallAt;
  if (elapsed < 1000) {
    await new Promise((resolve) => setTimeout(resolve, 1000 - elapsed));
  }
  lastUpstreamCallAt = Date.now();
}

/** Parse breach name strings from a real XposedOrNot JSON payload. */
export function parseBreachNames(payload) {
  if (!payload || payload.Error) return [];
  const raw = payload.breaches;
  if (!Array.isArray(raw)) return [];

  // XposedOrNot v1 wraps breach names in a nested array: breaches: [["Epik", ...]]
  const flat = Array.isArray(raw[0]) ? raw.flat() : raw;
  const unique = new Set(
    flat.filter((name) => typeof name === 'string' && name.trim().length > 0).map((s) => s.trim())
  );
  return [...unique];
}

function isCacheFresh(cacheRow) {
  if (!cacheRow?.fetched_at) return false;
  const ageMs = Date.now() - new Date(cacheRow.fetched_at).getTime();
  return ageMs < env.xonCacheHours * 60 * 60 * 1000;
}

/**
 * Look up breaches for an encrypted email, reusing cached results within XON_CACHE_HOURS.
 * Raw email is decrypted briefly in memory only on a cache miss and never logged.
 */
export async function lookupEmailBreaches(emailHash, encryptedEmail) {
  const cached = await breachCacheRepo.findByEmailHash(emailHash);
  if (cached && isCacheFresh(cached)) {
    const parsedJson =
      typeof cached.response_json === 'string'
        ? JSON.parse(cached.response_json)
        : cached.response_json;
    return {
      fromCache: true,
      status: cached.status,
      breaches: cached.status === 'found' ? parseBreachNames(parsedJson) : [],
    };
  }

  await throttleUpstream();

  const rawEmail = decrypt(encryptedEmail);
  const baseUrl = process.env.XON_BASE_URL || env.xonBaseUrl;
  const url = `${baseUrl.replace(/\/$/, '')}/check-email/${encodeURIComponent(rawEmail)}`;

  let res;
  try {
    res = await axios.get(url, {
      timeout: 8000,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ExposureGuard/1.0',
      },
      validateStatus: () => true,
    });
  } catch {
    throw new AppError(
      'UPSTREAM_ERROR',
      'Could not reach breach lookup service (timeout or network error).',
      502
    );
  }

  if (res.status === 429) {
    throw new AppError(
      'RATE_LIMITED',
      'Breach lookup rate limit reached. Please wait a minute and try again.',
      429
    );
  }

  if (res.status === 404 || (res.status === 200 && res.data?.Error)) {
    const cacheObj = { status: 'not_found', breaches: [] };
    await breachCacheRepo.upsert({
      emailHash,
      status: 'not_found',
      responseJson: cacheObj,
    });
    return { fromCache: false, status: 'not_found', breaches: [] };
  }

  if (res.status !== 200) {
    throw new AppError(
      'UPSTREAM_ERROR',
      `Breach lookup returned unexpected status ${res.status}.`,
      502
    );
  }

  const breaches = parseBreachNames(res.data);
  const status = breaches.length > 0 ? 'found' : 'not_found';

  // Store parsed breaches without echoing the raw email in response_json
  await breachCacheRepo.upsert({
    emailHash,
    status,
    responseJson: { status: res.data?.status || status, breaches: res.data?.breaches || [] },
  });

  return { fromCache: false, status, breaches };
}
