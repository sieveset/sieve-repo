# 09 — Reviews: assignment & blind submission

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

Review intake: Sieve invites Reviewers to a Job's panel; they accept or decline, then submit blind Reviews. **Panels are invite-only (D8, PRD A6):** Reviewers never browse or join Jobs themselves.

- Matching/assignment flow (Genkit where the current flow uses LLMs, pure; service orchestrates) triggered when the Job hits the threshold; creates Review Assignments in the decision gate (`pending-decision`) carrying two deadlines — a decision deadline and a review deadline; notifies matched reviewers.
- **Decision gate** (machine per issue 01): `pending-decision` → `pending` (accepted — the review deadline starts) | `declined` (explicit) | `expired` (decision deadline lapsed, sweep per issue 11). Every Assignment starts as an invitation from Sieve; there is no self-proposal mode. Neither decline nor expiry counts as a missed deadline; a declined/expired slot is backfilled by a *new* `pending-decision` Assignment (the batch still needs 3, or 5 after expansion, reaching `submitted`).
- The initial batch is exactly 3 Reviewers; the one-time Expansion (issue 10) adds two more through this same assignment mechanism — matching must exclude Reviewers already assigned, declined, or kicked on the Job.
- **Invitations page:** a Reviewer sees their own invitations and accepts or declines them there.
- Blind view: reviewers see only sanitized profiles (bio + CV), no identity — enforced in the service, not the UI.
- Review submission: 0–100 scoring per criterion; **only the assigned reviewer can submit on their own Assignment** (Principal check in the service); submission is all-or-nothing across the batch's Applications and updates the Assignment state machine (`pending → submitted`); submission after a kick is impossible (state machine).
- Job moves to `under-review` when the review stage starts (state machine).
- Old review actions replaced; signatures stable by default (ADR-0002).

## Acceptance criteria

- [ ] In dev: 10th passing Application triggers assignment of 3 reviewers with deadlines and notifications
- [ ] A reviewer sees only anonymized profiles in the review surface
- [ ] A reviewer cannot submit for an Assignment that isn't theirs (service-level rejection test)
- [ ] Double submission on the same Assignment is rejected (state machine)
- [ ] Decision-gate accept starts the review deadline; decline/expiry leaves the batch short and the backfill creates a new `pending-decision` Assignment without a missed-deadline count
- [ ] A `kicked` Assignment cannot be submitted (state machine)
- [ ] Old review action code deleted
- [ ] A Reviewer sees only their own invitations and can accept or decline them; there is no way to browse or join a Job
- [ ] Legacy access removed in the same change that writes the first new-shaped document: the `reviewAssignments` rules, their tests and the `reviewAssignments` index are gone, and every remaining page that used them is replaced or shows the shared "unavailable" component (issue 02 task 5). No page loads forever

## Blocked by

- `08-skill-test-applications.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded (D8–D10, D17): invite-only panels — Sieve invites 3 panelists + 1 standby at **publication** (not at an applicant threshold); 24h to commit; 72h from Panel Start; missed deadline → `removed`; `step-down` is unpaid; `pending-decision`/`intake` modes are gone. Reviews use the 8-question 1–5 rubric with Insufficient Evidence (not 0–100). Review Acceptance (auto in pilot, manual optional) gates pay. Assignment machine per the issue 01 kit. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-31 — No Insufficient Evidence (D27, PRD A12, issue 19): the review form offers only the five scored anchors — no "Insufficient Evidence / Unable to Assess" option. Rubric content is not loaded by any issue yet: before the first real review, load the role rubrics with the founder-approved rewording of every score-1 anchor and of the reviewer instruction (issue 27), so a 1 covers "little or no demonstrated capability, including when no relevant evidence was submitted".
- 2026-10-31 — Justification on every Response (D28, PRD A12, issue 20): the review form requires a justification for every score; the service passes the Job Policy's `minJustificationChars` (default 40) to `validateReviewSet` and shows its per-question issues (`justification-required`, `justification-too-short`, `justification-too-long` — max 2000) next to each question so the Reviewer can fix and resubmit. Nothing is persisted for an invalid submission.
- 2026-10-31 — Source data (D29, PRD A12, issue 21): every Review that passes completeness is stored **permanently** — whether its Assignment is later accepted or rejected, the Job cancelled, or the Application withdrawn. The Review repository exposes **no update or delete methods**; corrections are a separate audited record (post-pilot). `validateReviewSet` takes each pool Application's frozen `evidencePackageId` and records it on the Review.
- 2026-10-31 — Candidate Report (D33, PRD A14, issue 25): Clients read each deciding Reviewer's scores and Justifications under an anonymous label. The invitation and review form must say so, and tell Reviewers never to identify themselves in a justification.
- 2026-10-31 — Volunteer Reviewers (D34, PRD A15, issue 26): `inviteReviewer` receives the Reviewer profile's `volunteerAgreement` and freezes `payoutWaived` on the Assignment. The invitation and the commit page state "volunteer review (agreed on …)" when it is set. On acceptance or release-paid, call `payDueFor(assignment, job)` and post only a non-null amount.
- 2026-12-07 — Issue 02 task 5 grilling: invite-only is decided, and the main text now says so. The legacy browse-and-join pages, `actions/reviews.ts` and the matching flow are deleted and can be read at commit `06f2903`. The Reviewer's applicant list and review page show the "unavailable" component until this issue replaces them. The name `reviews` is free: the legacy client star ratings that used it are gone, and the rules deny it.
- 2026-12-12 — Issue 02 task 7 grilling: add a panel-invitation entry to the Notification catalogue (`shared/infra/notifications`), with `identity` the Review Assignment id. The `reviewer-admitted` email promises "we'll email you when you're invited".
