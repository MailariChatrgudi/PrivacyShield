# Phase 7 – Dashboard, history, account deletion, app polish

**Goal**: Complete user-facing app with accurate counts and clean UI states.

## Build
1. `dashboard.service` + `GET /dashboard/summary` via SQL aggregation (`COUNT` with conditional sums), scoped to the user.
2. `GET /scans` history UI, requests filters (`?status=`).
3. `DELETE /account` (password required) -> single `DELETE FROM users` with cascades; client clears token and shows goodbye page.
4. Client Dashboard: stat cards Tracked / Removed / Pending / Not removable, split progress bar, recent activity, "Run new scan", skeletons, empty state for new users, animated counters.
5. App-wide polish: toasts, error boundary, 404 page, responsive sidebar, keyboard navigation.

## Verification script checks
- Create known data (via API) and assert exact summary numbers (e.g. tracked 6, pending 5, notRemovable 1, then admin marks 3 removed -> removed 3, pending 2).
- Summary for a brand new user is all zeros.
- User A cannot see user B's counts.
- `DELETE /account` with wrong password -> 401/403; correct -> 200; afterwards DB has **no rows** for that user in any table (script counts rows across tables).
- History lists scans newest first.

## Acceptance checklist
- [ ] Dashboard numbers equal DB truth (spot-check with SQL)
- [ ] Empty, loading and error states exist on every page
- [ ] Mobile layout (390px) usable
- [ ] `npm run verify:phase7` (+ regression) all PASS

## Student task
Add a "last scan date" field to the dashboard summary and display it.

## Viva prep
Show the SQL for the dashboard counts. Why aggregate in SQL instead of in JavaScript? What does cascade deletion guarantee?
