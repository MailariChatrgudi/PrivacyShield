---
name: phase-verifier
description: Use when a development phase is finished or the user asks to verify a phase. Runs the phase verification script, walks the checklist, and reports honest PASS/FAIL before the phase gate.
---
# Phase verifier
1. Open `docs/phases/PHASE-XX.md` for the current phase.
2. Start required services (MySQL, server, mock-sources if the phase needs them).
3. Run `npm run verify:phaseN` (server folder). Record the real output.
4. Walk the **Acceptance checklist**. For UI items, run the app and check in the browser; note what you saw.
5. Report a table: item | PASS/FAIL | evidence (command output or observation).
6. If anything fails: fix it, re-run everything. Do **not** mark partial work as done.
7. When all pass, write the phase report (skill `phase-report`) and STOP. Ask the human to reply `approved phase N`.
