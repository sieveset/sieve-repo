# 14 — Admin: claim gate + core console

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The admin console core, gated on the `admin` custom claim.

- Every admin service verifies `principal.isAdmin` and rejects all other Principals — service-level, not UI-level.
- Console services built over the other features' **service APIs** (never their repositories): user list/detail, Jobs, Applications, Reviews/Assignments browsing with search/filter.
- React Query for list-heavy surfaces; live views where needed.
- Admin reads cross-user data server-side (Admin SDK) — the browser never queries other users' collections directly (deny-by-default rules already forbid it).
- Admin dashboard overview (counts/statuses) as the landing view.
- Old admin page server logic replaced; signatures stable by default (ADR-0002).
- **Admin promotion/demotion procedure** (document alongside the console): set/clear the `admin` custom claim via the Admin SDK; the claim only propagates on the user's next token refresh (up to ~1h), so the procedure is: set the claim → force the user to re-login (or explicitly note the delay) → verify the console rejects their pre-refresh token.

## Acceptance criteria

- [ ] A non-admin Principal is rejected by every admin service (authorization tests across the board)
- [ ] An admin (claim set in dev) can open the console and browse users, Jobs, Applications, Reviews
- [ ] Admin data comes through server-side services (no client-SDK cross-user reads in the console)
- [ ] Filtering/search on the main lists works
- [ ] Old admin server logic deleted

## Blocked by

- `06-job-posting.md`
- `09-review-assignment.md`
- `10-occc-shortlist.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Admin surfaces now include the Job Classification queue (approve / return / reject, D3) and Review Acceptance in manual mode (D10). See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-12-07 — Issue 02 task 5 grilling: two notes.
  - **Decide how suspension works in the new system.** The legacy `status: 'Suspended'` lives on the users doc, which only an admin can change; the new guards don't read it. Disabling the Firebase account already ends access on the next request.
  - Admin pages that read a collection become unavailable when the owning issue removes its legacy rules. Use the Firebase console until this issue and issue 15 replace them.
