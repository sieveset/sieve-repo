# 10 — Reviews: OCCC evaluation → shortlist or expand

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The Sieve core: statistical concordance decides the Shortlist (PRD stories 22–25; glossary terms Expansion, Winning Trio, Inconclusive Batch).

- When the required Reviews for the initial batch (3 Reviewers) are submitted, compute the **OCCC** across them (shared/occc).
- **OCCC ≥ threshold** (domain constant `OCCC_THRESHOLD = 0.7`; one comparison rule for both decision points, exactly-at-threshold is concordant): accept the scores, seed the Shortlist with the top three Applications (the Client may later extend it with ranked candidates — issue 13), advance the Job to `shortlist-ready` (the `shortlisted` state records later Client engagement — issue 13), notify the Client and the shortlisted Professionals. The decision reads the `point_estimate` only (bootstrap off at call time).
- **OCCC ≤ threshold**: run the one-time **Expansion** — create exactly two additional Review Assignments (5 Reviewers total, Job → `expanded-review`), notify. No second expansion exists.
- **When all 5 Reviews are in**: evaluate the OCCC of each of the C(5,3) Reviewer trios; adopt the **Winning Trio** (highest OCCC; ties broken by the lexicographically smallest sorted reviewer-id tuple — the pure selection/ranking function ships in issue 01). The trio's Reviews alone determine the ranking and Shortlist; the other two Reviewers' Reviews are retained but feed nothing except pay and reliability statistics.
- **Winning Trio OCCC ≥ threshold** → shortlist as above (batchOutcome: concordant).
- **Winning Trio still below threshold** → the batch is **Inconclusive**: mark it, notify the Admin, start the configurable grace period (default 24h). The Admin may approve the below-threshold Shortlist (trigger: admin-approved), force a re-shortlist, re-run the review (**implemented as: close this Job + post a new one** — no back-edge in the Job machine), or close the Job (issue 15 builds the surface; this issue builds the service methods). At expiry with no Admin action, the sweep (issue 11) resolves it by shortlisting the Winning Trio (batchOutcome: shortlisted-below-threshold, trigger: grace-period-expired). The pipeline never blocks indefinitely.
- **Participation events**: on batch resolution, write one event per Reviewer who submitted: `stage` (initial/expansion), `batchExpanded`, `inDecidingPanel` (initial trio of unexpanded batches; Winning Trio of expanded ones), `batchOutcome` (concordant/shortlisted-below-threshold/admin-forced/job-closed), plus `trigger` for shortlisted-below-threshold. No composite scores are stored — rates are derived at read time.
- All status movement through the Job/Application state machines; notification calls via the shared notifications service.
- Domain guards full data before any OCCC call (all 3 or 5 Reviews present, every Application scored by every evaluated Reviewer, ≥ 2 Applications); the legacy "OCCC = 1 for single-candidate jobs" default is dropped — Jobs with too few applicants to form a matrix are a service policy in issues 06/09, not a concordance-math concern.
- Old review-processing action code replaced; signatures stable by default (ADR-0002).

## Acceptance criteria

- [ ] In dev, a batch with concordant scores (OCCC ≥ 0.7) seeds a 3-candidate Shortlist and fires the correct notifications
- [ ] A discordant batch expands exactly once (two new Review Assignments, Job in `expanded-review`); a second expansion is impossible
- [ ] With all 5 Reviews in, the highest-OCCC trio is adopted and the ranking/Shortlist derives solely from that trio's Reviews; the two un-picked Reviewers' Reviews are stored but excluded from ranking
- [ ] A below-threshold Winning Trio marks the batch Inconclusive, notifies the Admin, and — at grace-period expiry with no Admin action — auto-shortlists the trio (shortlisted-below-threshold, trigger: grace-period-expired)
- [ ] All four Admin actions on an Inconclusive batch work at the service level: approve (trigger: admin-approved), force re-shortlist, re-run (closes this Job + posts a new one), close Job
- [ ] Participation events are written per Reviewer at resolution with correct stage / batchExpanded / inDecidingPanel / batchOutcome
- [ ] OCCC threshold boundary cases tested (just above, just below, and exactly at 0.7 — exactly at threshold is concordant — initial and Winning Trio)
- [ ] Illegal status sequences are impossible (state machine tests)
- [ ] Old process-reviews action code deleted

## Blocked by

- `09-review-assignment.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded in part (D9, D11, D12, D15, D22): Shortlist is openings+2 via Availability Reconfirmation, not 'top three'. Decisions use the OCCC point estimate on the Agreement Method matrix (candidate default, item alternative); unassessable Applications are excluded explicitly. Inconclusive Panel admin actions are approve / select another trio / cancel with refund ('force re-shortlist' and 're-run' dropped); too-few-assessable escalations cancel with refund at expiry. Participation events are replaced by `PanelDecision` records. The pure logic is delivered by issue 01; this issue wires services. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): Admin cancel of an Inconclusive Panel on a waived Job records `refundDue: false` and creates no refund; Client copy says "cancel", not "cancel with refund". Reviewer pay is unchanged.
- 2026-10-31 — No Insufficient Evidence (D27, PRD A12, issue 19): every Response is a 1–5 score, so no Application is ever excluded from a panel's matrix or ranking. The `too-few-assessable` escalation, its cancellation reason and the `insufficient-evidence` disclosure are gone; only an expanded panel can escalate (Inconclusive Panel), so `escalateJob(job, actor, now)` takes no reason. An initial Panel Decision is only `concordant` or `expanded`.
- 2026-10-31 — Aggregation-v2 (D30, PRD A12, issue 22): a Candidate Score is the total of a Review's question scores; the ranking orders by the Panel Score — `panelAggregation` total (default) | mean | median of the deciding trio's Candidate Scores — and the Application records `panelScore` (formerly `finalScore`). Every Panel Decision records `panelAggregation` in its methods.
- 2026-10-31 — Tie handling (D31, PRD A12, issue 23): rankings use competition ranks (1, 2, 2, 4). `tieHandling` `break-by-spread` (default) orders equal Panel Scores by smaller spread; `keep-ties` never uses spread. Equal keys share a rank; ranking entries carry `spread`, `min`, `max`, `tied`. Every Panel Decision records `tieHandling`.
- 2026-10-31 — Straight to Delivery (D32, PRD A13, issue 24): no Availability Reconfirmation. When the ranking is final the service calls `buildShortlist({ job, ranking, withdrawnApplicationIds })`, then the resolution command (`resolveConcordant` / `approveEscalatedRanking` / `selectEscalatedTrio` / `expireEscalationGrace`) with its `summary` — the Job goes straight to `delivered` — and `shortlistApplication` / `passOverApplication` for every remaining Application, in one transaction with the Introductions. An empty Shortlist → system cancel `no-available-candidates`. **Panel Start nudge:** at Panel Start, notify every qualified Professional that their application is with the panel and that they should withdraw now if no longer available.
- 2026-12-07 — Issue 02 task 5 grilling: the legacy review processing is already deleted (the `occc`, `ai-occc` and `process-reviews` flows, the shortlist actions, and the old OCCC copies `lib/occc_js` and `lib/occc.ts`) and can be read at commit `06f2903`. `packages/occc` is the only OCCC code.
- 2026-12-12 — Issue 02 task 7 review: the Panel Start nudge is likely the first Notification kind with display data (a Job title). It brings back `shared/infra/notifications/catalogue.test.ts`, with a test that changing only display data leaves `notificationIdentity` the same (task 7 grilling, Q9).
