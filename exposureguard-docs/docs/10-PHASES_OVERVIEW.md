# 10 – Phases Overview

Every phase ends with a **gate**: verification script green + checklist ticked + phase report written + human says `approved phase N`.

| Phase | Name | Delivers | Requirements | Suggested day |
|---|---|---|---|---|
| 0 | Foundation | repos, tooling, health check, design tokens, app shell | - | Day 1 |
| 1 | Database | schema, migrations, seeds, DB utilities | - | Day 1 |
| 2 | Auth, roles, consent | register/login/me, consent flow, middleware | FR-01..03, NFR-01,02,05 | Day 2 |
| 3 | Mock sources | fake listing sites, seeds for sources | - | Day 2 |
| 4 | Identifiers, OTP, email breach scan | add/verify identifiers, XposedOrNot + cache | FR-04..07, NFR-04,06 | Day 3 |
| 5 | Phone scan | scanner, findings, masked results UI | FR-08,09, NFR-07 | Day 3-4 |
| 6 | Removal and admin | requests, erasure email, admin statuses/sources | FR-10..12,14,15,18 | Day 4 |
| 7 | Dashboard and account | counts, history, delete account, app UI polish | FR-13,16,17 | Day 5 |
| 8 | Public immersive site | home, problem, solution, how, privacy, about, 3D | FR-19, NFR-08,10 | Day 5-6 (can start earlier in parallel) |
| 9 | Hardening and demo | tests, security review, seed demo, screenshots, report material | all | Day 6-7 |

## Verification approach
- **Automated**: `server/scripts/verify/phaseN.mjs` hits the running API/DB and prints `PASS`/`FAIL` per check; exit code 1 on any failure. Run `npm run verify:phaseN`. Each verify script also runs the previous phases' checks quickly (`--regression` flag) so nothing silently breaks.
- **Manual**: UI checklist per phase, with screenshots saved to `docs/screenshots/phaseN-*.png` (the report team needs them).
- **Evidence**: paste real output into `PHASE-XX.report.md`.

## Time-pressure rule
If time runs out, cut in this order: Phase 8 extras (custom cursor, postprocessing) -> FR-16 history -> FR-17 account deletion -> FR-18. Never cut verification.

## Parallel work for the 3 documentation members
After each approved phase they use `PHASE-XX.report.md` (section 8) to write the matching report chapter parts and collect screenshots.
