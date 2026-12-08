# Phase 1 Report – Database

## 1. What was built
Phase 1 sets up the MySQL database layer (`exposureguard`, `utf8mb4`, `InnoDB`) using raw SQL via `mysql2/promise` (no ORM). A connection pool, parameterised `query()` helper, `withTransaction()` wrapper, and `pingDb()` health check were added in `server/src/config/db.js`. Seven numbered SQL migration files (`001_users.sql` through `007_audit_logs.sql`) create all 10 schema tables, foreign keys (`ON DELETE CASCADE` / `RESTRICT` / `SET NULL`), unique constraints, and indexes, tracked in `schema_migrations`. An idempotent seed script (`seed.js`) creates the admin user (`admin@exposureguard.test`) and the 8 mock listing sources (6 with contact emails, 2 without). The `/api/v1/health` endpoint now reports live `db: true/false`, and a Mermaid ER diagram was added in `docs/diagrams/er.md`.

## 2. Files created/changed
- `server/src/config/db.js` – `mysql2/promise` connection pool, parameterised `query()`, `withTransaction()`, and `pingDb()`.
- `server/src/db/migrations/001_users.sql` – Creates `users` table with unique email and role enum.
- `server/src/db/migrations/002_consents.sql` – Creates `consents` table with FK to `users` (`ON DELETE CASCADE`).
- `server/src/db/migrations/003_identifiers_otp.sql` – Creates `monitored_identifiers` and `otp_codes` tables.
- `server/src/db/migrations/004_sources_breach_cache.sql` – Creates `sources` and `breach_cache` tables.
- `server/src/db/migrations/005_scans_findings.sql` – Creates `scans` and `findings` tables.
- `server/src/db/migrations/006_removal_requests.sql` – Creates `removal_requests` table with unique `finding_id`.
- `server/src/db/migrations/007_audit_logs.sql` – Creates optional `audit_logs` table (`ON DELETE SET NULL`).
- `server/src/db/migrate.js` – Creates `exposureguard` DB if missing and applies pending `.sql` migrations in order.
- `server/src/db/seed.js` – Idempotently inserts 1 admin user (bcrypt) and missing mock listing sources inside a transaction (never overwrites existing source edits).
- `server/src/routes/index.js` – Updated `GET /api/v1/health` to query `pingDb()` and return live `db` boolean.
- `exposureguard-docs/docs/diagrams/er.md` – Mermaid ER diagram matching all 10 schema tables.
- `server/scripts/verify/phase1.mjs` – Automated Phase 1 verification script (8 checks + Phase 0 regression).

## 3. Key concepts
- **Connection Pool (`db.js`)**: Instead of opening a new phone call to MySQL for every single query, a pool keeps up to 10 open lines ready to reuse, making requests faster and safer under load.
- **Database Migrations (`001..007`)**: Numbered SQL scripts tracked in `schema_migrations` act like version control for database tables — anyone cloning the project gets the exact same schema by running `npm run db:migrate`.
- **Transactions (`withTransaction`)**: Wrapping related inserts/updates in `BEGIN` / `COMMIT` / `ROLLBACK` is like a bank transfer — either both the debit and credit succeed together, or neither happens.
- **3NF & Cascade Deletes**: Source contact emails are stored once in `sources` (3NF) so updating one row fixes it everywhere, while `ON DELETE CASCADE` ensures deleting a user automatically wipes their consents, identifiers, scans, findings, and requests.
- **Hash + Encrypt**: Hashing (`HMAC-SHA256`) creates a one-way fingerprint for duplicate detection (`UNIQUE(user_id, type, value_hash)`), while encryption (`AES-256-GCM`) acts like a locked box so the server can still unlock the raw phone/email during a scan or erasure email.

## 4. How data flows
1. Developer runs `npm run db:migrate` -> `migrate.js` connects to MySQL, creates `exposureguard` if missing, reads `schema_migrations`, and executes each new `.sql` file in numerical order.
2. Developer runs `npm run db:seed` -> `seed.js` opens a transaction, hashes `ADMIN_SEED_PASSWORD` with `bcrypt`, inserts the admin if absent, and inserts any missing mock listing sources (preserving admin edits to existing rows).
3. Client or test hits `GET /api/v1/health` -> Express calls `pingDb()` (`SELECT 1`) on the `mysql2` pool and returns `{ success: true, data: { status: "ok", db: true } }`.

## 5. Verification evidence
`npm run db:migrate` (run twice):
```
[migrate] Applying 001_users.sql...
...
[migrate] Applying 007_audit_logs.sql...
[migrate] Applied 7 migration(s) successfully.
--- 2nd run ---
[migrate] Database is already up to date (0 new migrations).
```

`npm run db:seed` (idempotent, insert-missing-only):
```
[seed] Admin user already exists: admin@exposureguard.test
[seed] Sources checked (0 inserted, 8 already existed).
[seed] Done. Admins: 1, Listing sources: 8.
```

`npm run verify:phase1`:
```
━━━ ExposureGuard – Phase 1 Verification ━━━

  ✅ PASS  All 11 expected tables exist in exposureguard
  ✅ PASS  Full cascade delete verified: 0 rows remain in all 7 user-linked tables
  ✅ PASS  Unique constraints reject duplicate user email and duplicate identifier
  ✅ PASS  withTransaction rolls back on error
  ✅ PASS  Seed idempotent: 1 admin, 8 listing sources (6 with email, 2 without)
  ✅ PASS  Seed preserves existing source contact_email (insert missing only)
  ✅ PASS  Migrate twice is a no-op (0 new migrations)
  ✅ PASS  GET /api/v1/health reports db:true

━━━ Running Phase 0 Regression Checks ━━━
  ... (6/6 Phase 0 checks passed)
  ✅ PASS  Phase 0 regression suite passed

━━━ Phase 1 Results: 9 passed, 0 failed ━━━
```

Environment note: Tests ran against **MySQL 9.6.0** locally on Windows 11 (project docs target MySQL 8+). All Phase 1 migrations and queries ran cleanly on MySQL 9.6.0.

## 6. Student task
Write a SQL query in `exposureguard-docs/docs/sql/student-queries.sql` that lists **every source** (even those with zero findings) along with the number of findings recorded for it so far (`name`, `type`, `finding_count`). Below the query in a SQL comment (`--`), explain **which JOIN type** you chose (`LEFT JOIN` vs `INNER JOIN`) and why.

## 7. Viva questions
1. **How is our schema in Third Normal Form (3NF)?**
   *Model answer:* Every non-key column depends solely on its table's primary key (`the key, the whole key, and nothing but the key`). For example, `contact_email` lives only in `sources`, not repeated in `findings` or `removal_requests`, so updating it once updates all references cleanly.
2. **Why did we use `ON DELETE CASCADE` on `consents`, `monitored_identifiers`, and `scans`, but `ON DELETE RESTRICT` on `sources`?**
   *Model answer:* When a user deletes their account (FR-17), all their personal data (`consents`, `identifiers`, `scans`, `findings`, `removal_requests`) must be wiped automatically with zero orphan rows (`CASCADE`). A `source` should not be deleted if historical `findings` or `removal_requests` still point to it (`RESTRICT`), keeping referential integrity intact.
3. **What is a database transaction, and where do we use `withTransaction`?**
   *Model answer:* A transaction groups multiple SQL statements into one atomic unit (ACID): either all succeed (`COMMIT`) or all revert (`ROLLBACK`). We use `withTransaction` in `seed.js` and will use it whenever writing across multiple tables (e.g., creating removal requests).
4. **Why do we both hash AND encrypt monitored identifiers (`value_hash` + `value_encrypted`)?**
   *Model answer:* `value_hash` (HMAC-SHA256) is deterministic and one-way, so MySQL can enforce uniqueness (`UNIQUE(user_id, type, value_hash)`) and look up `breach_cache` without storing raw values. `value_encrypted` (AES-256-GCM) is reversible so the server can decrypt the phone/email in memory only when scanning mock sites or sending an erasure email.
5. **Why does `db.js` use parameterised queries (`?` placeholders) instead of template strings?**
   *Model answer:* Parameterised queries separate SQL structure from user-supplied data at the protocol level, preventing SQL injection attacks where malicious input could alter the query.

## 8. For the report team
- **Figures to draw:** Entity-Relationship (ER) Diagram from `exposureguard-docs/docs/diagrams/er.md` (10 tables + relationships).
- **Screenshots to take:**
  - `docs/screenshots/phase1-migrate-seed.png` – PowerShell showing `npm run db:migrate` and `npm run db:seed`.
  - `docs/screenshots/phase1-verify.png` – PowerShell showing `npm run verify:phase1` passing 8/8 checks.
  - `docs/screenshots/phase1-health.png` – Browser or curl showing `/api/v1/health` returning `{"success":true,"data":{"status":"ok","db":true}}`.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-01-01 | `npm run db:migrate` (empty DB, then repeat) | 7 migrations applied; 2nd run applies 0 | Pass (7 applied, then 0) |
| TC-01-02 | `npm run db:seed` (run twice + after source edit) | 1 admin + 8 sources; no duplicates; existing edits kept | Pass (1 admin, 8 sources, edit preserved) |
| TC-01-03 | Delete user with consent -> identifier -> otp -> scan -> finding -> removal_request | 0 rows remain in all 7 user-linked tables | Pass (0 rows in all 7 tables) |
| TC-01-04 | Insert duplicate user email / identifier | Rejected with `ER_DUP_ENTRY` | Pass (both rejected) |
| TC-01-05 | `withTransaction` throws midway | Inserted row rolled back (`0` rows found) | Pass (rolled back) |
| TC-01-06 | `GET /api/v1/health` | HTTP 200, `{ status: "ok", db: true }` | Pass (`db: true`) |
