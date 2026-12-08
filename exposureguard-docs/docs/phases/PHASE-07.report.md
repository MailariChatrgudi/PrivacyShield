# Phase 7 Report – Dashboard (demo-grade)

## 1. What was built
Phase 7 implements the authenticated user dashboard (`GET /api/v1/dashboard/summary` and `client/src/pages/app/Dashboard.jsx`). On the server, `dashboard.service.js` aggregates all counts directly in MySQL using parameterised `COUNT(*)` and conditional `SUM(CASE WHEN ...)` queries scoped strictly to `req.user.id`: `identifiers`, `scans`, `exposures`, `tracked`, `removed`, `pending`, `notRemovable`, plus the 5 most recent removal requests (`recentRequests`). On the client, `Stat.jsx` animates numeric counters (respecting `prefers-reduced-motion`), and `Dashboard.jsx` displays the 4 stat cards, a split progress bar showing the Removed / Pending / Not removable breakdown, recent requests with status pills, a "Run new scan" CTA, loading skeletons, an onboarding empty state for new users, and responsive mobile layout (`390px`). *(Scope note: per demo-grade scope, `history` page, `DELETE /account`, and `change-password` were skipped.)*

## 2. Files created/changed
- `server/src/services/dashboard.service.js` – Conditional SQL aggregation for user-scoped dashboard counts + recent 5 requests.
- `server/src/controllers/dashboard.controller.js` – HTTP handler for `/api/v1/dashboard/summary`.
- `server/src/routes/dashboard.routes.js` & `server/src/routes/index.js` – Mounts `GET /api/v1/dashboard/summary` behind `auth`.
- `client/src/components/ui/Stat.jsx` – Reusable animated stat card (`requestAnimationFrame` cubic ease-out, reduced-motion aware).
- `client/src/pages/app/Dashboard.jsx` – 4 stat cards, split progress bar, recent requests list, empty/loading/error states, responsive grid.
- `server/scripts/verify/phase7.mjs` – Verifies zero state for new user, exact SQL counts across 6 -> 3 removed / 2 pending / 1 not removable, user isolation, and Phase 6..0 regression.
- `server/scripts/verify/phase6.mjs` – Extended with checks that no raw phone/email appears in `/removal-requests` or `/admin/removal-requests` and admin `PUT /admin/sources/:id` edits `contact_email`.

## 3. Key concepts
- **SQL Aggregation (`COUNT` + `SUM(CASE WHEN ...)`)**: Calculating totals inside MySQL instead of fetching all rows into JavaScript keeps memory usage tiny and returns one small JSON object even if a user runs hundreds of scans.
- **User Scoping (`WHERE user_id = ?`)**: Passing `req.user.id` from the verified JWT into every SQL query guarantees User A's dashboard never includes User B's counts.
- **Split Progress Bar**: Three flex segments sized by percentage (`removed`, `pending`, `notRemovable`) paired with explicit text labels so status is never conveyed by colour alone.

## 4. How data flows
1. Dashboard mounts -> `GET /api/v1/dashboard/summary` with `Authorization: Bearer <jwt>`.
2. `auth` middleware verifies JWT -> `dashboard.service.getSummary(req.user.id)` runs 5 parameterised SQL queries in parallel via `Promise.all`.
3. Client renders `Stat` cards (animated count-up), split progress bar, and the 5 most recent requests.

## 5. Verification evidence
Client build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 1678 modules transformed.
✓ built in 5.93s
```

`npm run verify:phase7`:
```
━━━ ExposureGuard – Phase 7 Verification ━━━

  ✅ PASS  New user dashboard summary returns all zeros
  ✅ PASS  Dashboard SQL counts (6->3 removed, 2 pending, 1 locked) & user isolation verified

━━━ Running Phase 6 (+ 5..0) Regression Checks ━━━
  ... (6/6 P6 incl. zero-raw-PII & admin contact_email edit, 6/6 P5, 7/7 P4, 8/8 P3, 10/10 P2, 9/9 P1, 6/6 P0 passed)
  ✅ PASS  Phase 6..0 regression suite passed

━━━ Phase 7 Results: 3 passed, 0 failed ━━━
```

## 6. Student task
Add a `lastScanAt` field to `getSummary()` in `server/src/services/dashboard.service.js` using `MAX(started_at)` on `scans` and display `"Last scanned: ..."` in `Dashboard.jsx`.

## 7. Viva questions
1. **Why do we compute dashboard counts in SQL (`SUM(CASE WHEN ...)`) instead of fetching all rows and looping in JavaScript?**
   *Model answer:* SQL aggregation runs inside the database engine and transfers only one summary row over the network, avoiding `O(n)` row transfers and JavaScript memory overhead as scan history grows.
2. **How do you ensure User A never sees User B's dashboard numbers?**
   *Model answer:* Every query filters `WHERE user_id = ?` using `req.user.id` extracted from the signed JWT on the server — never trusting a `userId` sent from the client.
3. **Why does the split progress bar also show text percentages below it?**
   *Model answer:* Accessibility guidelines require never relying on colour alone to communicate state.

## 8. For the report team
- **Figures to draw:** Dashboard Aggregation Flow (`Dashboard.jsx -> GET /dashboard/summary -> 5 parallel SQL aggregates -> Stat Cards + Progress Bar`).
- **Screenshots to take:**
  - `docs/screenshots/phase7-dashboard-desktop.png` – Desktop view of `/app` with 4 stat cards, split progress bar, and recent requests.
  - `docs/screenshots/phase7-dashboard-390.png` – Mobile (`390px`) responsive view of `/app`.
  - `docs/screenshots/phase7-verify.png` – PowerShell showing `npm run verify:phase7` passing 3/3.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-07-01 | New user `GET /dashboard/summary` | All counts `0`, empty `recentRequests` | Pass (all zeros) |
| TC-07-02 | User with 6 requests -> Admin marks 3 removed | `tracked:6, removed:3, pending:2, notRemovable:1` | Pass |
| TC-07-03 | User B `GET /dashboard/summary` while User A has data | User B sees `0` | Pass |
