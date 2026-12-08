// db/migrate.js
// Creates the MySQL database if it doesn't exist, tracks applied migrations
// in `schema_migrations`, and runs any pending NNN_name.sql files in order.

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

export async function runMigrations() {
  // Connect without selecting a database first so we can CREATE DATABASE IF NOT EXISTS
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true, // needed to execute .sql files that define 2 tables
    charset: 'utf8mb4',
  });

  try {
    // 1. Ensure the database exists
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.changeUser({ database: env.db.name });

    // 2. Ensure schema_migrations tracking table exists
    await conn.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 3. Find already-applied migrations
    const [appliedRows] = await conn.query('SELECT filename FROM schema_migrations');
    const applied = new Set(appliedRows.map((r) => r.filename));

    // 4. Read migration files sorted by filename (001_..., 002_..., etc.)
    const files = (await fs.readdir(MIGRATIONS_DIR))
      .filter((f) => /^\d+_.*\.sql$/.test(f))
      .sort();

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }
      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      console.log(`[migrate] Applying ${file}...`);
      await conn.query(sql);
      await conn.execute('INSERT INTO schema_migrations (filename) VALUES (?)', [file]);
      count++;
    }

    if (count === 0) {
      console.log('[migrate] Database is already up to date (0 new migrations).');
    } else {
      console.log(`[migrate] Applied ${count} migration(s) successfully.`);
    }
    return count;
  } finally {
    await conn.end();
  }
}

// Run directly when invoked via `npm run db:migrate`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[migrate] Error:', err);
      process.exit(1);
    });
}
