# ExposureGuard (working title) – Agent Instructions

You are working on a **VTU 5th-semester mini project** built by a student who must be able to **explain and defend every line**. Quality, clarity and verifiability matter more than feature count.

## What this project is
A web app where an Indian user registers, gives consent, verifies a phone number (simulated OTP), adds an email, and scans for exposure:
- **Email** -> real XposedOrNot breach API (cached in MySQL).
- **Phone** -> our own **mock listing websites** (a separate Express app, `mock-sources/`).
Results are masked. The user authorises removal; the system **sends an erasure-request email** and **tracks status** (pending / removed / not_removable). **The system never deletes data held by others.**

## Read these first, in this order
1. `docs/01-PROJECT_CONTEXT.md`  2. `docs/02-PROJECT_DETAILS.md`  3. `docs/03-REQUIREMENTS.md`
4. `docs/04-ARCHITECTURE.md`  5. `docs/05-DATABASE.md`  6. `docs/06-API.md`
7. `docs/07-DESIGN.md`  8. `docs/08-MOCK_SOURCES.md`  9. `docs/09-AGENT_GUIDE.md`
10. `docs/10-PHASES_OVERVIEW.md`, then only the current `docs/phases/PHASE-XX.md`.

## Stack (do not change without asking)
React (Vite, JavaScript) + Tailwind | Node.js + Express | MySQL 8 with `mysql2` (raw SQL, **no ORM**) | JWT + bcrypt | Nodemailer (Ethereal in dev) | Axios + Cheerio | XposedOrNot API.
Ports: client 5173, server 5000, mock-sources 5001. OS of the student: **Windows 11 (PowerShell)**.

## Non-negotiable rules
- Work on **one phase at a time**. Never build the whole project in one go.
- A phase is **not done** until its verification script passes and its checklist is ticked. Then STOP and wait for the human to say `approved phase N`.
- Do not add features that are not in `docs/03-REQUIREMENTS.md`. Subscription, payments, real-site scraping and real SMS are **out of scope**.
- Never invent API responses, test results or numbers. Run the code and report what really happened.
- Never log or return raw phone numbers/emails/passwords. See `.agents/rules/00-guardrails.md`.
- Small, readable code with comments explaining *why*. No clever one-liners the student cannot explain.
- After each phase write `docs/phases/PHASE-XX.report.md` (see skill `phase-report`).
