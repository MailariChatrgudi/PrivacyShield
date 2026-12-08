// services/listingScan.service.js
// Scans all active mock listing websites in parallel using Axios + Cheerio.
// Never stores raw HTML or raw phone numbers — findings use maskedSnippet only.

import axios from 'axios';
import * as cheerio from 'cheerio';
import { env } from '../config/env.js';
import * as sourceRepo from '../repositories/source.repo.js';
import { decrypt } from '../utils/crypto.js';
import { toTenDigits } from '../utils/normalize.js';

/**
 * Scan active listing sources for a verified phone identifier.
 * @param {{ value_encrypted: string, value_masked: string }} identifier
 */
export async function scanPhoneListings(identifier) {
  const sources = await sourceRepo.listActiveListingSources();
  if (sources.length === 0) {
    return {
      status: 'failed',
      errorMessage: 'No active listing sources configured.',
      hits: [],
      failedSources: [],
    };
  }

  // Decrypt phone briefly in memory only to build the mock directory query
  const rawPhone = decrypt(identifier.value_encrypted);
  const phone10 = toTenDigits(rawPhone);
  const baseUrl = (process.env.MOCK_SOURCES_URL || env.mockSourcesUrl).replace(/\/$/, '');

  // Query every active source in parallel with a 5 s timeout per source
  const settled = await Promise.allSettled(
    sources.map(async (source) => {
      const url = `${baseUrl}/site/${source.slug}/directory`;
      const res = await axios.get(url, {
        params: { phone: phone10 },
        timeout: 5000,
      });
      return { source, html: res.data };
    })
  );

  const hits = [];
  const failedSources = [];

  for (let i = 0; i < settled.length; i++) {
    const source = sources[i];
    const outcome = settled[i];

    if (outcome.status === 'rejected') {
      failedSources.push({ slug: source.slug, name: source.name });
      continue;
    }

    const $ = cheerio.load(outcome.value.html);
    const cards = $('.listing-card');

    cards.each((idx, el) => {
      const city = $(el).find('.city').text().trim();
      hits.push({
        sourceId: source.id,
        title: idx === 0 ? 'Public listing' : `Public listing #${idx + 1}`,
        maskedSnippet: identifier.value_masked,
        detailsJson: city ? { city } : null,
        removable: Boolean(source.contact_email),
      });
    });
  }

  let status = 'completed';
  let errorMessage = null;

  if (failedSources.length === sources.length) {
    status = 'failed';
    errorMessage = 'All listing sources failed or timed out.';
  } else if (failedSources.length > 0) {
    status = 'partial';
    errorMessage = `Failed sources: ${failedSources.map((s) => s.name).join(', ')}`;
  }

  return { status, errorMessage, hits, failedSources };
}
