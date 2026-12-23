# 08 — Applications: skill test → review pool

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The application pipeline entry: skill assessment, then admission to the review pool.

- Applying to a Job (only for published Jobs, own eligibility checked via Principal).
- **Skill Test**: AI-generated multiple-choice test based on the Job's skills (pure Genkit flow); the session (including correct answers) is stored server-side; only questions reach the client. If test generation can't finish within the Vercel function duration budget (see issue 07's check), generation runs tier-2 via the outbox and the apply flow waits for the generated session.
- Grading is entirely server-side; pass threshold 5/10 (domain rule).
- Application state machine (states and table per issue 01): `applied` → `test-pending` → `in-review` on pass, or `test-failed` on fail (single attempt — no retakes); the Professional may `withdraw`; `voided` if the Job ends before batch resolution.
- The anonymized profile (from issue 07) is what enters the pool — never identity data.
- Old application/test actions replaced; signatures stable by default (ADR-0002).

## Acceptance criteria

- [ ] A professional applies in dev, receives a generated test, answers it, and passes → Application enters `in-review` (the Job moves to `under-review` per its own machine)
- [ ] Failing (< 5/10) → Application `test-failed`; cannot enter the pool; no retake path exists
- [ ] Correct answers never reach the client (test returns questions only); re-grading on resubmit of a completed session is impossible
- [ ] Cannot apply to another user's Application / another user's test session (Principal ownership tests)
- [ ] Old test/application action code deleted
- [ ] Legacy access removed in the same change that writes the first new-shaped document: the `applications` rules, their tests and both `applications` indexes are gone, and every remaining page that used them is replaced or shows the shared "unavailable" component (issue 02 task 5). No page loads forever

## Blocked by

- `06-job-posting.md`
- `07-user-onboarding.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded (D5–D7, D16): the AI Skill Test is replaced by bank-based **Screening** (Eligibility Checks + Knowledge Check from the role's versioned Question Bank; pass mark per role, default 5/10; one attempt; 30-minute session). Applying = starting screening; Seats cap the Qualified Pool at 12 with an Intake Queue and Seat Holds. Application machine per the issue 01 kit (`screening → qualified → in-review → ranked → …`). Services must run seat updates inside a Firestore transaction. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-31 — Source data (D29, PRD A12, issue 21): the Evidence Package frozen at Screening pass is immutable and kept **permanently** (Reviews reference it by id). Its repository is append-only (no update or delete methods). Account deletion must anonymize an Evidence Package, never delete it (it is already sanitized).
- 2026-12-07 — Issue 02 task 5 grilling: the legacy apply, test and application code is already deleted (`actions/applications.ts`, `generate-test-flow.ts`) and can be read at commit `06f2903`. `/professional/apply` and `/professional/apply/test` show the "unavailable" component. This issue also brings back withdrawing an Application, on the server: the legacy button was a browser write.
