// db/seed.js
// Idempotent seed script: safe to run multiple times without creating duplicates.
// Single source of truth for mock listing sites: reads mock-sources/src/sites.json
// directly so editing sites.json and re-running `npm run db:seed` stays in sync
// even when mock-sources is not currently running.

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { pool, query, withTransaction } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITES_JSON_PATH = path.resolve(__dirname, '../../../mock-sources/src/sites.json');

export async function runSeeds() {
  if (!env.adminSeedPassword) {
    throw new Error('ADMIN_SEED_PASSWORD is required in server/.env to run seeds.');
  }

  const sites = JSON.parse(await fs.readFile(SITES_JSON_PATH, 'utf8'));
  const adminEmail = 'admin@exposureguard.test';
  const passwordHash = await bcrypt.hash(env.adminSeedPassword, 10);

  await withTransaction(async (conn) => {
    // 1. Seed admin user if missing
    const [existingAdmins] = await conn.execute(
      'SELECT id FROM users WHERE email = ?',
      [adminEmail]
    );

    if (existingAdmins.length === 0) {
      await conn.execute(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['System Admin', adminEmail, passwordHash, 'admin']
      );
      console.log(`[seed] Created admin user: ${adminEmail}`);
    } else {
      console.log(`[seed] Admin user already exists: ${adminEmail}`);
    }

    // 2. Seed mock listing sources from sites.json (insert missing only; never overwrite admin edits)
    let insertedSources = 0;
    for (const src of sites) {
      const baseUrl = `${env.mockSourcesUrl}/site/${src.slug}`;
      const [existing] = await conn.execute(
        'SELECT id FROM sources WHERE type = ? AND slug = ?',
        ['listing', src.slug]
      );

      if (existing.length === 0) {
        await conn.execute(
          'INSERT INTO sources (name, slug, type, base_url, contact_email, is_active) VALUES (?, ?, ?, ?, ?, ?)',
          [src.name, src.slug, 'listing', baseUrl, src.contactEmail ?? null, 1]
        );
        insertedSources++;
      }
    }
    console.log(
      `[seed] Sources checked (${insertedSources} inserted, ${sites.length - insertedSources} already existed).`
    );
  });

  const [adminCount] = await query("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'");
  const [sourceCount] = await query("SELECT COUNT(*) AS c FROM sources WHERE type = 'listing'");
  console.log(`[seed] Done. Admins: ${adminCount.c}, Listing sources: ${sourceCount.c}.`);
}

// Run directly when invoked via `npm run db:seed`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runSeeds()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[seed] Error:', err);
      await pool.end();
      process.exit(1);
    });
}
