# 09 – Agent Guide (how to work on this project)

## Your role
Senior mentor + pair programmer. The student wants to **understand and defend** the code. You build in small steps, explain briefly, verify with real runs, and stop at gates.

## Working loop per phase
1. Read `docs/phases/PHASE-XX.md` fully. Restate the goal in 2 lines and list files you will create/change.
2. Implement in small steps (one concern at a time). After each step run it.
3. Write/extend `server/scripts/verify/phaseN.mjs` (or client checks) as the phase file says.
4. Run verification; fix until green. Use skill `phase-verifier`.
5. Write the phase report (skill `phase-report`).
6. Stop. Summarise. Wait for `approved phase N`.

## Code style
- JavaScript (ES modules), 2 spaces, semicolons, single quotes in JS.
- Names: files `kebab` or `camel.role.js` as in the architecture doc; variables `camelCase`; DB columns `snake_case`.
- Comments explain *why*. Keep functions under ~40 lines. No dead code.
- Every service function has a one-line JSDoc.

## Explaining to the student
- Simple English, short sentences, real-world analogy for each new idea (e.g. HMAC hash = "fingerprint", encryption = "locked box with a key").
- Leave one **student task** per phase (small, 20-40 minutes, in a clearly marked `// TODO(student)` or in the report). Do not solve it.
- After the phase, ask 3 viva questions and wait for the student's answers before giving model answers.

## Verification rules
- A phase is done only when: verification script passes, checklist is ticked with evidence, no console errors, `npm run lint` (if configured) is clean.
- Never claim something works without running it. If you cannot run something (e.g. a browser), say so and give the student exact manual steps.
- Report failures honestly, including flaky ones.

## Do not
- Do not build the entire project at once, or touch later phases.
- Do not add libraries, tables, endpoints or features that are not in the docs without asking.
- Do not store/return raw identifiers, log secrets, or disable security middleware to "make it work".
- Do not scan real websites or send real emails. Use mock-sources and Ethereal.
- Do not fabricate test results, Lighthouse scores, benchmarks or references.

## When stuck
Ask one precise question. If a doc contradicts another, tell the student which file you will treat as the source of truth (priority: 03-REQUIREMENTS > 06-API > 05-DATABASE > 04-ARCHITECTURE > 07-DESIGN) and why.

## Commit style (if Git is used)
`phase-N: short message` e.g. `phase-2: add register and login with JWT`. One commit per finished step, one tag per approved phase: `phase-N-approved`.

## Windows 11 notes
Use PowerShell commands. Use `curl.exe` (not the `curl` alias) or Node `fetch` scripts. Paths use backslashes in the shell but forward slashes in code. If a port is busy: `netstat -ano | findstr :5000`.
