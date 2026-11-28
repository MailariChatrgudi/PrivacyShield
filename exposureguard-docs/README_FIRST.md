# How to use this pack (Antigravity)

1. Create a folder `exposureguard` on your PC. Copy **everything in this pack** into it (keep `AGENTS.md`, `.agents/`, `docs/`, `STARTUP_PROMPT.md` at the root).
2. Open that folder in Antigravity as the workspace. It reads `AGENTS.md` and `.agents/rules/*.md` automatically; skills live in `.agents/skills/`.
3. Install Node.js LTS, MySQL 8 and Git on Windows 11 first. Create an empty MySQL user/password and keep them ready for `.env`.
4. Open `STARTUP_PROMPT.md`, copy its text, paste it into the agent panel (use Planning mode if you have it).
5. Work one phase at a time. After each phase: run the verify script yourself, look at the app in the browser, do your **student task**, answer the viva questions, then reply `approved phase N`.
6. Send each `docs/phases/PHASE-XX.report.md` and screenshots to the documentation team.

## File map
- `AGENTS.md` – always-on short brief for the agent
- `.agents/rules/` – guardrails (always on) + client/server conventions (loaded by path)
- `.agents/skills/` – `phase-verifier`, `phase-report`, `immersive-frontend`
- `docs/01..09` – context, details, requirements, architecture, database, API, design, mock sources, agent guide
- `docs/10-PHASES_OVERVIEW.md` and `docs/phases/PHASE-00..09.md` – the build plan with verification gates
- `STARTUP_PROMPT.md` – the first prompt to paste

If docs disagree, priority is: requirements > API > database > architecture > design.
