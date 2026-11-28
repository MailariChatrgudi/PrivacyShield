---
trigger: glob
globs: server/**
description: Backend layering and conventions for server and mock-sources
---
- Layering: `routes -> controllers -> services -> repositories -> MySQL`. Controllers have no SQL. Repositories have no business logic.
- Validate every request body/query with `express-validator`; central error middleware returns the envelope.
- Use `async/await`; wrap controllers with `asyncHandler`.
- DB: `mysql2/promise` pool in `config/db.js`; multi-step writes use a transaction.
- Migrations are numbered `.sql` files in `server/src/db/migrations`; run with `npm run db:migrate`.
- Each phase adds `server/scripts/verify/phaseN.mjs` (Node 18+ `fetch`, prints PASS/FAIL, exit code 1 on failure) and an npm script `verify:phaseN`.
- Rate-limit login and OTP routes. Use `helmet` and a restricted `cors` origin.
