# Phase 1 – Database

**Goal**: MySQL schema from `05-DATABASE.md` created by migrations; seed data; DB health.

## Build
1. `config/db.js`: `mysql2/promise` pool, `query(sql, params)` helper, `withTransaction(fn)` helper.
2. `db/migrate.js`: creates the DB if missing, a `schema_migrations` table, runs unapplied `NNN_name.sql` files in order.
3. Migrations: `001_users.sql`, `002_consents.sql`, `003_identifiers_otp.sql`, `004_sources_breach_cache.sql`, `005_scans_findings.sql`, `006_removal_requests.sql`, `007_audit_logs.sql`.
4. `db/seed.js`: admin user (bcrypt), 8 mock sources (see `08-MOCK_SOURCES.md`). Idempotent (safe to run twice).
5. Health endpoint now reports `db:true/false`.
6. `docs/diagrams/er.md` containing a Mermaid ER diagram matching the schema.
7. `verify/phase1.mjs`.

## Verification script checks
- All expected tables exist (query `information_schema`).
- Foreign keys exist and cascade: insert user -> consent -> delete user -> consent row gone.
- Unique constraints reject duplicates (user email; identifier per user+type+hash).
- Seed creates exactly 1 admin and 8 sources (6 with contact emails, 2 without); running seed twice does not duplicate.
- Migrate twice is a no-op.
- Health shows `db:true`.

## Acceptance checklist
- [ ] `npm run db:migrate` works from empty DB and is repeatable
- [ ] `npm run db:seed` works and is idempotent
- [ ] ER diagram file exists and matches tables
- [ ] No SQL string concatenation of user input anywhere
- [ ] `npm run verify:phase1` (+ regression of phase 0) all PASS

## Student task
Write a SQL query (in `docs/sql/student-queries.sql`) listing each source with the number of findings so far. Explain the JOIN you used.

## Viva prep
Explain 3NF using our tables. Why `ON DELETE CASCADE`? What is a transaction? Why hash AND encrypt identifiers?
