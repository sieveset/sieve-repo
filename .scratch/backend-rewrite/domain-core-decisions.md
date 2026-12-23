# Domain core — decision log (grilling session for issue 01)

Running record of decisions made while fleshing out `issues/01-domain-core.md`. Source for the final implementation prompt. Newest decisions at the bottom.

## D1 — Source-of-truth precedence

1. **Product authority:** `docs/feature_docs/sieve_pilot_spec_scope_evaluation_pricing.md` (26 Sep 2026), `docs/feature_docs/sieve_reviewer_assessment_framework_v1.md`, `docs/feature_docs/features.md`.
2. `docs/feature_docs/sieve_hiring_process_flow.md` (2-23-26) yields wherever it conflicts with the pilot spec.
3. PRD, `CONTEXT.md` and the issues are rewritten to match (1). ADRs keep authority over **architecture** only.
4. Pilot-spec items marked open ("we can debate this") become **configurable parameters** in the domain, never hard-coded constants.

## D2 — Evaluation Fee (replaces 10% Commitment Fee)

- Term: **Evaluation Fee** (Commitment Fee retired). Glossary updated.
- Rule: `evaluationFee(tier, pricingSchedule): Money` — pure lookup by **Panel Tier** (`standard` | `senior`). Never derived from budget, openings, or Expansion.
- `PricingSchedule = { version, tiers: { standard: { evaluationFee: Money, reviewerPayout: Money }, senior: {...} } }` — data (admin-editable settings), passed into the domain; never a code constant.
- Job freezes `{ tier, pricingVersion, evaluationFee, reviewerPayout }` at Job Classification approval (D3/D15), before payment. Refunds/payouts/audit read the frozen values.
- `Money = { amountMinor: integer, currency: 'USD' }`. Integer minor units only; USD only for pilot; currency always carried.
- Budget stays on the Job as Professional-visible information only; no pricing role.
- Legacy "reviewer pool = 50% of fee" is dead; per-Reviewer payout per tier comes from the schedule.

## D3 — Panel Tier selection & Job Classification gate

- Client **chooses** the Panel Tier in the wizard, with Sieve guidance, **at or above the Job's Minimum Tier**. Upgrades allowed; below-floor rejected (Client may request Admin review).
- Tiers are **ordered** (`standard < senior`); implement as an ordered list so a third tier is a data change.
- **Job Classification** gate before payment: `draft → submitted → (approve) → awaiting-payment`. Admin may also *return to draft* (with note) or *reject*. Price frozen at approval.
- The `approve` edge is **actor-agnostic**: pilot = Admin; later = automated classifier auto-approves when role maps to an active rubric, confidence ≥ policy threshold, tier ≥ floor, and no novel client-suggested screening questions. Otherwise → Admin queue.
- Record on the Job from day one: `JobClassification { proposedRole, proposedTier, finalRole, minimumTier, decidedBy: 'admin'|'system', method: 'manual'|'rules'|'model', confidence?, reason?, decidedAt }` — labelled data for the future classifier.
- Invariant at approval: `tier >= minimumTier` and the role maps to an active rubric (RoleDefinition).
- Reviewer eligibility includes `reviewer.qualifiedTier(role) >= job.tier`.

## D4 — Pipeline ends at Delivery; no in-platform hire

- Job's success terminal state is **`delivered`** (Shortlist released + Introductions sent simultaneously). Nothing on the Job changes after it.
- Removed from the domain: offers, `offer-pending`, `hired`, `offer-declined`, `hiresRequired` filling, Client-driven Shortlist extension, Client withdraw after delivery.
- `openings` (1–3) kept: Shortlist size = `openings + 2`; minimum qualified pool = `openings + 4`.
- **Hire Outcome**: Client-reported record (30-day follow-up or ad hoc) — hired Application ids, satisfaction, optional consented compensation. Never gates state.
- **Availability Reconfirmation** before Delivery: each proposed Shortlist member confirms available + within budget; decline/timeout → replaced by next-ranked. Is a Job state + Application sub-flow (details TBD).
- Client sees the **Shortlist only**; full ranking retained internally (supports future next-candidate guarantee without redesign).
- **Unblinding at Delivery**, shortlisted Professionals only (identity, rate, contact). Non-shortlisted stay anonymous forever.
- Glossary: Shortlist, Availability Reconfirmation, Delivery, Introduction, Hire Outcome added; "Hire" retired.

## D5 — Application Window, Qualified Pool, Panel Start

- Settings (configurable, Job stores actuals): `applicationWindowDays = 7`, `extensionDays = 7`, `clientDecisionDays = 7`, `screeningSessionMinutes = 30`, `minimumProceedPool = 4`.
- Window ends in two moments: **intake close** (`applicationsCloseAt`: no new Applications/screening sessions) and **pool settlement** (`applicationsCloseAt + screeningSessionMinutes`: all in-flight sessions finished/expired; pool counted).
- At pool settlement, Qualified Pool size `p`, openings `n`:
  - `p >= n + 4` → **Panel Start** (pool released to Reviewer Panel).
  - `p < n + 4` and extension unused → auto-extend once (no Client action).
  - `p < n + 4` after extension → await **Client decision**: proceed (only offered if `p >= minimumProceedPool`; limitation recorded on Job and disclosed at Delivery) or cancel with full refund. `p < minimumProceedPool` → refund only.
  - No Client decision within `clientDecisionDays` → Job cancelled + full refund (automatic).
- **Panel Start** is the single refund boundary: Client cancel before → full refund; after → none. Review deadlines start at Panel Start.
- Shortlist size = `min(n + 2, p)`. A Shortlist may equal the whole pool (ranked, not filtered) when the Client proceeds with a small pool.
- **Exhausted ranking**: if Availability Reconfirmation drops candidates and no next-ranked Application remains, the Shortlist shrinks; Delivery discloses "k of target slots filled".

## D6 — Pool cap: Seats, Intake Queue, Seat Holds (no overflow, no waitlist)

- UX principle: **a candidate never spends effort that can be discarded.** Hence no waitlist and no post-pass exclusion.
- `maxPanelPool = 12` (config). `occupiedSeats = passedCount + runningSessions + activeHolds`. New screening session allowed iff `occupiedSeats < maxPanelPool` **and** intake is open **and** (if a hold exists for this Professional, it is theirs). Enforced by a pure domain rule; service runs it inside a Firestore transaction.
- Seat released when a session fails/expires or a hold lapses. `passedCount == maxPanelPool` → intake closes permanently; pool settles immediately (no in-flight sessions can exist at that point).
- **Intake Queue** (FIFO) when all Seats occupied. On Seat release, head is offered a **Seat Hold** for `seatHoldMinutes = 60` (config), capped at `applicationsCloseAt`, and notified (email + push).
- IntakeQueueEntry lifecycle: `waiting → offered(holdExpiresAt) → claimed | lapsed`; `waiting|offered → closed-out` when intake closes for good (entrant notified). Also `waiting → left` (Professional leaves the queue). Lapsed → next in line offered.
- Hold/queue expiry handled by the scheduled sweep (same mechanism as review deadlines).
- `maxPanelPoolHard` and `waitlisted` from the earlier proposal are **dropped**.

## D7 — Screening (replaces AI-generated Skill Test)

- Term **Screening** (Skill Test retired). Two parts, both required to pass:
  - **Eligibility Checks** — Professional-declared yes/no answers (available by date, works within stated budget, Job-listed required qualifications). Any "no" → fail with recorded reason. Captures the Professional's **rate for this Job** (blinded until Delivery; this is the rate unblinded then).
  - **Knowledge Check** — `questionCount = 10` (config) questions drawn at random from the role's versioned **Question Bank** + client-suggested questions approved at Job Classification. Pass iff `score >= passMark`; `passMark` configurable **per role**, default 5/10.
- No AI generation in the pilot. `ScreeningQuestionSource` interface; bank implementation now, AI-tailored source later.
- Session stores question **versions** + correct answers server-side only; grading server-side; **one attempt per Application**; expires after `screeningSessionMinutes`.
- Random draw uses an **injected RNG** (domain never calls `Math.random`).
- Screening is **per Application** (no cross-Job reuse in pilot).
- New lifecycle **ScreeningSession**: `started → passed | failed | expired`. A running session occupies a Seat (D6).

## D8 — Reviewer Panel formation (invite-only pilot)

- At publication Sieve invites **3 panelists + 1 standby**. Acceptance = commitment to review within `reviewDeadlineHours = 72` (config) **of Panel Start**; invitation shows the Job's expected Panel Start.
- Before Panel Start: decline or no answer within `acceptanceWindowHours = 24` → slot empty; Admin invites a replacement as a **new** Review Assignment. No reliability penalty.
- After Panel Start: panelist misses review deadline → **removed**, `missedDeadlines++`; **standby activated** with a fresh `reviewDeadlineHours`; if no standby, Admin invites a replacement with a fresh deadline. Admin alerted in both cases.
- Expansion (+2): the **unused standby first**, then Admin invites. Expansion reviewers must never have been assigned/declined/removed on this Job.
- `checkReviewerEligibility(reviewer, job, activeAssignmentCount) → { eligible, reasons[] }`: Reviewer role & active; `qualifiedTier(job.role) >= job.tier`; no declared conflict with the Job's Client; hasn't applied to this Job; `activeAssignmentCount < maxActiveEvaluations (2)`; never assigned/declined/removed on this Job.
- **Active evaluation** = assignment accepted and not yet submitted/removed/released.
- Assignment is **actor-agnostic**: records `assignedBy: 'admin' | 'system'` (future weighted-random auto-assignment plugs in).
- Job ends before Panel Start → all assignments **released**, nobody paid.
- Unactivated standby released at Delivery, unpaid.
- ReviewAssignment carries `position: 'panelist' | 'standby' | 'expansion'`; activated standby becomes `panelist`.
- Vocabulary: "kicked" → **removed**.

## D9 — Review content, aggregation, agreement input, ranking

- **Review** = one Reviewer × one Application: 8 **Responses** `{ questionVersionId, score: 1..5 | 'insufficient-evidence', rationale? }`; rationale **required** for insufficient-evidence. Records rubric (RoleDefinition) version; immutable after submission.
- Assignment submission = a Review for **every** Application in the Qualified Pool (all-or-nothing).
- **Aggregation Method `aggregation-v1`** (versioned): Candidate Score = mean of the 1–5 scores, ignoring insufficient-evidence; valid only if `scoredCount >= minAssessedQuestions (5)`; else the Application is **unassessable** by that Reviewer.
- Unassessable: if any Reviewer in the evaluated panel/trio marks an Application unassessable → excluded from that panel's matrix and ranking, not shortlistable, recorded `excluded: insufficient-evidence`. If remaining Applications `< minimumProceedPool` → escalate to Admin (no OCCC on a tiny matrix).
- **Agreement Method** (versioned), two matrix builders — both built:
  - `candidate` (**default**): rows = assessable Applications, cols = Reviewers, cells = Candidate Scores.
  - `item` (alternative): rows = (assessable Application × question) pairs, cols = Reviewers, cells = raw 1–5 scores; a row where any Reviewer answered insufficient-evidence is dropped (recorded count). Candidate-level exclusion still applies first.
  - Same builder used for initial trio and each of the C(5,3) trios.
- **Ranking**: final score = mean of the deciding panel's Candidate Scores, desc; tie → smaller across-reviewer std deviation; tie → Application id ascending (deterministic).
- Client sees rank, per-question aggregated results, combined rationale, strengths/risks. **Individual Reviewer scores never shown to the Client.**
- Every panel decision records `{ aggregationMethodVersion, agreementMethod, threshold }`.
- ⚠️ Founder sign-off pending on the agreement statistic/threshold/matrix default.

## D10 — Review Acceptance & Reviewer pay trigger

- **Completeness** validated synchronously at submit (every pool Application reviewed; all 8 Responses; rationale on every insufficient-evidence). Incomplete → rejected as a validation error, never persisted, not a state.
- **Quality acceptance** is a state step: `submitted → accepted | rejected`.
- Policy `reviewAcceptance: 'auto' | 'manual'` (pilot default `auto`). `manual`: Admin decides within `acceptanceReviewHours = 24`; timeout → auto-accepted. Edge actor-agnostic; `acceptedBy/rejectedBy: 'admin' | 'system'` recorded.
- Only **accepted** Reviews feed OCCC, ranking, and pay.
- `rejected` requires a reason; unpaid; increments Reviewer's `qualityRejections` (separate from `missedDeadlines`); panel backfilled as for removal (standby first, then Admin invite, fresh deadline).
- Pay trigger = `accepted`: one Wallet credit of the Job's frozen `reviewerPayout`, idempotency key = Assignment id. Applies to panelists, activated standbys, expansion reviewers — regardless of Winning Trio membership or panel outcome.
- Accepted is terminal; later issues handled via an audited correction record (post-pilot), never by mutating the Review.

## D11 — Panel resolution (concordance decision, Expansion, Winning Trio, Inconclusive)

- **Decisions use the OCCC point estimate only**, computed via `multipleReviewersOCCC` on the Agreement Method's matrix (D9). Never via `computeOCCC` (it always bootstraps for >2 raters).
- Initial panel: 3 accepted Reviews → one OCCC. Expansion: C(5,3) = 10 trios → 10 point estimates → Winning Trio = max.
- **Bootstrap CI** (`computeOCCC`, BCa, seed 1001, 2000 resamples, 95%) computed **once, on the deciding panel's matrix only**, after the decision; stored as metadata `{ ciLower, ciUpper, method, seed, resamples }` for deferred threshold research. Never read by any decision. Measured: 12×3 ≈ 22 ms, 96×3 (item mode) ≈ 65 ms.
- **Degenerate**: non-finite OCCC (0/0 when all cells equal) → not concordant, flagged `no-variance`; such a trio is never chosen as Winning Trio.
- Threshold: `occc >= threshold` is concordant. `threshold = 0.7` default, **configurable**, versioned inside the Agreement Method, recorded on every decision.
- Winning Trio tie (|Δ| < 1e-12) → lexicographically smallest sorted reviewer-id tuple.
- One Expansion only (3 → 5); no second Expansion ever.
- **Inconclusive** (Winning Trio below threshold): Admin alerted; grace period `inconclusiveGraceHours = 24` (config). Admin actions:
  1. **approve** Winning Trio ranking as below-threshold Shortlist (`trigger: admin-approved`);
  2. **select a different trio** of the five, reason required (`batchOutcome: admin-forced`);
  3. **cancel with full refund** ("Sieve cannot deliver"); Job ends; all accepted Reviewers still paid (`batchOutcome: job-cancelled`).
  - Grace expiry with no action → system performs (1) (`trigger: grace-period-expired`).
- Issue 10's "force re-shortlist" and "re-run (close + post new Job)" are **dropped**.
- **Disclosure**: below-threshold Shortlists (admin-approved or grace-expired) are **disclosed to the Client** at Delivery. Delivery carries `disclosures: ('small-pool' | 'below-threshold' | 'ranking-exhausted')[]`.
- Vocabulary: "Inconclusive Batch" → **Inconclusive Panel**.

## D12 — Availability Reconfirmation & Application withdrawal

- Starts when the ranking is final (concordant / admin-approved / admin-forced / grace-expired): Job → `confirming-availability`.
- Ask the top `min(n + 2, rankableCount)` ranked Applications **in parallel**: "still available and within {budget} at your stated rate?" Rate is the one captured at Screening (not editable here).
- `availabilityResponseHours = 48` (config). Decline or no response → Application `unavailable`; the **next-ranked** not-yet-asked Application is asked immediately with a fresh window.
- **Never over-ask** (no speculative extra confirmations — D6 principle). Because higher-ranked are always asked first, a confirmation guarantees inclusion; message: "Confirm to be included in the shortlist."
- Ends when the target count confirmed **or** no ranked Application remains to ask (→ `ranking-exhausted` Disclosure). Delivery immediately follows. Shortlist order = ranking order among confirmed.
- `reconfirmationAlertHours = 96` (config): Admin alerted; no automatic cut-off.
- Per-Application reconfirmation sub-state: `asked → confirmed | declined | lapsed`.
- **Withdrawal**: Professional may withdraw any time before Delivery. Before Panel Start → Application removed from pool, Seat released. After Panel Start → Reviews retained (OCCC integrity), Application `withdrawn`, skipped for the Shortlist like `unavailable`. Panel matrix never recomputed after decision.

## D13 — Money model: Transaction / double-entry Ledger / derived Wallet (ADR-0004)

- **Transaction** = one payment-provider operation: `kind: 'charge' | 'refund' | 'payout'`, `purpose` (e.g. `evaluation-fee`, `wallet-funding`, `reviewer-payout`, `fee-refund`), states `pending → succeeded | failed`. Terminal self-transitions are idempotent no-ops (`succeeded → succeeded`); cross-terminal throws. Refund is a separate Transaction referencing its charge; the charge's `refunded` is a **derived** flag (not a state). Only verified provider webhooks advance a Transaction; provider event ids stored.
- **Ledger**: immutable append-only `LedgerEntry { postingId, account, amountMinor (signed), currency, postedAt }`. **Posting** = entries summing to zero, `postingKey` idempotency key (e.g. `fee-charge:{txId}`, `review-accepted:{assignmentId}`, `payout-requested:{payoutId}`). Pure domain builders produce postings; `assertBalanced` throws if Σ ≠ 0 or currency mixed.
- **Accounts**: `client-wallet:{uid}`, `reviewer-wallet:{uid}`, `payout-in-flight:{uid}`, `sieve:revenue`, `sieve:reviewer-expense`, `provider:stripe-clearing` (and `provider:paypal-clearing` if PayPal ships).
- **Postings table**:
  - Fee paid by card (charge succeeded): clearing → revenue
  - Wallet funded (charge succeeded): clearing → client-wallet
  - Fee paid from Wallet (no provider): client-wallet → revenue (requires balance ≥ fee)
  - Review accepted: reviewer-expense → reviewer-wallet (amount = Job's frozen reviewerPayout)
  - Payout requested: reviewer-wallet → payout-in-flight (requires balance ≥ amount)
  - Payout succeeded: payout-in-flight → clearing
  - Payout failed: payout-in-flight → reviewer-wallet
  - Card refund (refund Transaction succeeded): revenue → clearing
  - Wallet-paid fee refund: revenue → client-wallet (immediate)
- **Balances**: cached `walletBalances/{account}` only for user accounts, updated in the same Firestore transaction as the posting. System accounts: no balance doc; computed via `sum()` aggregation + nightly snapshot. A posting transaction locks at most one user balance doc.
- Nightly integrity check: Σ all entries = 0; every cached balance == aggregated sum.
- Ledger repository has **no update/delete** methods.
- Reviewers mostly EU/US → Stripe Connect is the payout rail for the pilot.

## D14 — Cancellation & refund rules

- Single terminal Job state `cancelled`, recording `cancellation { by: 'client'|'admin'|'system', reason, refundDue: boolean, at }`. Job reaches `cancelled` immediately; the refund is a separate refund Transaction; refund failure alerts Admin.
- Client actions by state: `draft` → delete (service op, not a transition); `submitted` → retract to `draft` or delete; `awaiting-payment` → back to `draft` (expire open checkout; nothing charged); published & before Panel Start → cancel, **full refund**; after Panel Start → cancel, **no refund**; `delivered` → nothing.
- System/Admin refunds (`refundDue: true`): small pool → Client chose refund or no decision (D5); Admin cancels an Inconclusive Panel (D11); Admin cancels because Sieve cannot deliver (e.g. no eligible panel).
- Admin cancel for other reasons (policy/fraud): Admin chooses `refundDue`, reason required.
- Pure rule `refundDueOnCancel(job, actor, adminChoice?)`: client → `panelStartedAt == null`; system → true; admin → per reason/choice.
- Reviewers on cancel **after Panel Start**: accepted Reviews already paid; accepted-but-unsubmitted Assignments **released and paid in full** (posting key `assignment-cancelled-paid:{assignmentId}`); unactivated standby & never-accepted invitations released unpaid. **Before Panel Start**: all released unpaid.
- Professionals notified; Intake Queue entries closed out; nobody unblinded.
- Glossary: **Cancellation** added ("withdraw" reserved for Applications).

## D15 — Job state machine (13 states; terminal: rejected, delivered, cancelled)

States: `draft`, `submitted`, `rejected`■, `awaiting-payment`, `accepting-applications`, `pool-settling`, `awaiting-client-decision`, `in-review`, `expanded-review`, `escalated`, `confirming-availability`, `delivered`■, `cancelled`■.

| # | From → To | Event | Actor | Guard / effect |
|---|---|---|---|---|
| 1 | draft → submitted | `submit` | client | wizard complete |
| 2 | submitted → draft | `retract-submission` | client | — |
| 3 | submitted → draft | `return-to-draft` | admin/system | note required |
| 4 | submitted → awaiting-payment | `approve` | admin/system | `tier >= minimumTier`, role has active rubric; freeze pricing; record JobClassification |
| 5 | submitted → rejected | `reject` | admin/system | reason required |
| 6 | awaiting-payment → draft | `revert-to-draft` | client | open checkout expired; edits require re-approval |
| 7 | awaiting-payment → accepting-applications | `publish` | system | fee charge succeeded or wallet posting done; sets `publishedAt`, `applicationsCloseAt`; panel invitations |
| 8 | awaiting-payment → cancelled | `expire-unpaid` | system | `now >= approvedAt + paymentWindowDays (30)`; no refund |
| 9 | accepting-applications → pool-settling | `close-intake` | system | `now >= applicationsCloseAt`; sets `intakeClosedAt` |
| 10 | accepting-applications → in-review | `start-panel` | system | `passedCount == maxPanelPool`; sets `intakeClosedAt`, `panelStartedAt` |
| 11 | pool-settling → accepting-applications | `extend` | system | `!extensionUsed && pool < openings+4`; sets `extensionUsed`, new `applicationsCloseAt` |
| 12 | pool-settling → in-review | `start-panel` | system | `pool >= openings+4` and no running sessions; sets `panelStartedAt` |
| 13 | pool-settling → awaiting-client-decision | `request-decision` | system | `extensionUsed && minimumProceedPool <= pool < openings+4`; sets `clientDecisionDueAt` |
| 14 | pool-settling → cancelled | `cancel` | system | `extensionUsed && pool < minimumProceedPool`; refundDue |
| 15 | awaiting-client-decision → in-review | `proceed` | client | adds `small-pool` disclosure; sets `panelStartedAt` |
| 16 | awaiting-client-decision → cancelled | `cancel` | client / system(timeout) | refundDue |
| 17 | in-review → confirming-availability | `resolve` | system | initial trio concordant |
| 18 | in-review → expanded-review | `expand` | system | initial trio below threshold (only source of expanded-review ⇒ single Expansion) |
| 19 | in-review/expanded-review → escalated | `escalate` | system | reason `inconclusive-panel` (from expanded-review only) or `too-few-assessable`; sets `escalationDeadline` |
| 20 | expanded-review → confirming-availability | `resolve` | system | Winning Trio concordant |
| 21 | escalated → confirming-availability | `approve-ranking` (admin) / `select-trio` (admin, inconclusive-panel only, reason) / `grace-expired` (system, inconclusive-panel only) | — | adds `below-threshold` (or `insufficient-evidence`) disclosure |
| 22 | escalated → cancelled | `cancel` | admin / system(grace-expired for too-few-assessable) | refundDue |
| 23 | confirming-availability → delivered | `deliver` | system | `confirmedCount == target` or (ranking exhausted and `confirmedCount >= 1`); adds `ranking-exhausted` if short |
| 24 | confirming-availability → cancelled | `cancel` | system | ranking exhausted and `confirmedCount == 0`; refundDue ("cannot deliver") |
| 25 | {accepting-applications, pool-settling, awaiting-client-decision, in-review, expanded-review, escalated, confirming-availability} → cancelled | `cancel` | client/admin | refund via `refundDueOnCancel` (D14) |

Rules confirmed:
- Failed payment keeps Job in `awaiting-payment` (Client retries without re-approval); `paymentWindowDays = 30` then `expire-unpaid`.
- `escalated` is a general Admin state with `escalationReason: 'inconclusive-panel' | 'too-few-assessable'`. Grace `inconclusiveGraceHours = 24` for both. Expiry default: inconclusive-panel → deliver Winning Trio ranking; too-few-assessable → cancel with refund. Admin for too-few-assessable: deliver assessable ranking (disclosure `insufficient-evidence`) or cancel with refund.
- Disclosures therefore: `small-pool | below-threshold | insufficient-evidence | ranking-exhausted`.
- Panel Start does not wait for a full panel: deadlines start for accepted panelists; empty slots get Admin invites with fresh deadlines; Admin alerted.

## D16 — Application state machine (13 states; 7 terminal)

States: `screening`, `qualified`, `in-review`, `ranked`, `reconfirming`, `confirmed`, and terminal `screening-failed`■, `excluded`■, `unavailable`■, `shortlisted`■, `not-shortlisted`■, `withdrawn`■, `voided`■.

| # | From → To | Event | Actor | Guard / effect |
|---|---|---|---|---|
| 1 | (new) → screening | `start-screening` | professional | Seat free or own Seat Hold (D6); no prior Application by this Professional to this Job; not the Job's Client; not on this Job's Reviewer Panel |
| 2 | screening → qualified | `pass` | system | all eligibility yes && knowledgeScore >= passMark; freeze **Evidence Package** |
| 3 | screening → screening-failed | `fail` / `expire` | system | `failureReason: 'eligibility' | 'knowledge' | 'expired'`; Seat released |
| 4 | qualified → in-review | `release-to-panel` | system | Job Panel Start (bulk) |
| 5 | in-review → ranked | `rank` | system | assessable by deciding panel; sets `rank`, `finalScore` |
| 6 | in-review → excluded | `exclude` | system | unassessable by deciding panel; `exclusionReason: 'insufficient-evidence'` |
| 7 | ranked → reconfirming | `ask-availability` | system | chosen per D12; sets `respondBy` |
| 8 | reconfirming → confirmed | `confirm` | professional | `now < respondBy` |
| 9 | reconfirming → unavailable | `decline` (professional) / `lapse` (system) | — | `unavailableReason: 'declined' | 'lapsed'` |
| 10 | confirmed → shortlisted | `deliver` | system | unblinded to Client |
| 11 | ranked → not-shortlisted | `deliver` | system | stays anonymous |
| 12 | {screening, qualified, in-review, ranked, reconfirming, confirmed} → withdrawn | `withdraw` | professional | before Panel Start: Seat released; after: Reviews retained |
| 13 | {same} → voided | `void` | system | Job cancelled |

- Application is created at screening start (no `applied` state). **ScreeningSession** is a server-only 1:1 data record (drawn question versions, answers, correct answers, `expiresAt`) — **no separate state machine** (supersedes D7's ScreeningSession lifecycle).
- One Application per (Professional, Job), ever.
- Glossary: **Evidence Package** added.

## D17 — ReviewAssignment state machine (13 states; 8 terminal)

Active: `invited`, `committed`, `standing-by`, `reviewing`, `submitted`. Terminal: `declined`■, `invitation-expired`■, `stepped-down`■, `removed`■, `rejected`■, `accepted`■, `released`■, `released-paid`■.

| # | From → To | Event | Actor | Guard / effect |
|---|---|---|---|---|
| 1 | (new) → invited | `invite` | admin/system | eligibility (D8) passes; `respondBy = now + acceptanceWindowHours`; `position` |
| 2 | invited → committed | `accept-invitation` | reviewer | position `panelist` && Job not yet at Panel Start |
| 3 | invited → reviewing | `accept-invitation` | reviewer | position `panelist`/`expansion` && Job past Panel Start; `reviewDueAt = now + reviewDeadlineHours` |
| 4 | invited → standing-by | `accept-invitation` | reviewer | position `standby` |
| 5 | invited → declined | `decline` | reviewer | no penalty |
| 6 | invited → invitation-expired | `expire-invitation` | system | `now > respondBy`; no penalty |
| 7 | committed → reviewing | `start-review` | system | Job Panel Start; `reviewDueAt = panelStartedAt + reviewDeadlineHours` |
| 8 | standing-by → reviewing | `activate` | admin/system | replacing a panelist or first expansion reviewer; position → `panelist`/`expansion`; fresh `reviewDueAt` |
| 9 | reviewing → submitted | `submit` | reviewer (own only) | `now <= reviewDueAt` (enforced by guard, not by sweep timing); complete (D10) |
| 10 | reviewing → removed | `miss-deadline` | system | `now > reviewDueAt` |
| 11 | submitted → accepted | `accept` | system(auto / manual timeout) / admin | **pay posting** `review-accepted:{id}` |
| 12 | submitted → rejected | `reject` | admin | reason required; backfill; unpaid |
| 13 | committed/standing-by/reviewing → stepped-down | `step-down` | reviewer | reason required; backfill; **unpaid** |
| 14 | invited/committed/standing-by → released | `release` | system | Job ended (cancelled/delivered) or slot no longer needed; unpaid |
| 15 | reviewing → released-paid | `release-paid` | system | Job cancelled after Panel Start; **pay posting** `assignment-cancelled-paid:{id}` |

- **Only `accepted` and `released-paid` are paid.** Stepped-down, removed, rejected, released, declined, expired are never paid, regardless of partial work.
- Vocabulary: invitation acceptance = **committed**; Review quality sign-off = **accepted**; Reviewer self-exit = **step-down** (`stepped-down`). "Withdraw" is reserved exclusively for a Professional withdrawing an Application (Job event renamed `retract-submission`; Payout never called a withdrawal).
- Reliability stats (missed deadlines = `removed`, quality rejections = `rejected`, step-downs, declines, expired invitations) are **derived at read time** by counting Assignments in terminal states — no stored counters (supersedes PRD's `missedDeadlines` user-doc counter).
- **Active evaluation** (D8 limit) = Assignment in `committed | standing-by | reviewing`.

## D18 — Transaction & IntakeQueueEntry machines

**Transaction**: `pending → succeeded | failed | cancelled`.
- `provider-succeeded` / `provider-failed`: only from verified provider webhooks.
- `cancel`: Sieve-initiated (e.g. Client reverts Job to draft), only after the provider **confirmed** it expired the session/order.
- Terminal self-transitions (same event replayed) are idempotent no-ops; all other transitions throw `IllegalTransitionError`.
- **Adapter mapping (Stripe charges follow the Checkout Session, not payment attempts)**: `checkout.session.completed` (payment_status paid) / `checkout.session.async_payment_succeeded` → succeeded; `checkout.session.expired` / `checkout.session.async_payment_failed` → failed; `payment_intent.payment_failed` = recorded attempt only (card can be declined then succeed within the same session).
- **Provider-truth anomaly**: a verified webhook requesting an illegal transition → stored as `ReconciliationAnomaly`, Admin alerted, webhook returns 200 (never dropped silently, never retried forever).

**IntakeQueueEntry**: `waiting → offered → claimed■ | lapsed■`; `waiting|offered → closed-out■` (intake closed for good); `waiting|offered → left■` (Professional leaves / turns down hold). Lapsed entrant may rejoin at the back as a new entry. At most one non-terminal entry per (Professional, Job).
(Supersedes D6's entry lifecycle wording.)

## D19 — Codebase layout: feature-first `@sieve/core` (ADR-0005)

```
packages/
  occc/   @sieve/occc  — ssm/ssm moved in unchanged (own tests, jstat dep)
  core/   @sieve/core
    tsconfig.json            strict config for all of core
    tsconfig.domain.json     lib ES2022, types [] — includes only src/shared/domain/** and src/features/*/domain/**
    src/
      shared/domain/         Money, ids, errors, Clock, Rng, state-machine kit, Settings
      shared/infra/          (issue 02)
      features/
        jobs/domain/         Job model+machine, classification, pricing & fee rules, window/pool-settlement rules, refund rule
        applications/domain/ Application model+machine, screening grading, seats, IntakeQueueEntry machine
        reviews/domain/      ReviewAssignment machine, eligibility, Review, aggregation, agreement, ranking, panel resolution
        delivery/domain/     reconfirmation selection, Shortlist, Disclosures, Hire Outcome
        payments/domain/     Transaction machine, ledger accounts/postings, wallet balance
        <feature>/index.ts   public API
src/app/actions/<feature>.ts   thin Server Action controllers (Next only)
functions/                      thin triggers (issue 03), esbuild-bundled
```
- Issue 01 scope: workspace wiring + `packages/occc` + `packages/core/src/shared/domain` + the five `features/*/domain` + their `index.ts`.
- No build step for packages (TS source; Next `transpilePackages: ['@sieve/core','@sieve/occc']`).
- Boundary rules (lint): cross-feature imports only via `index.ts`; domain→domain only along `shared ← jobs ← applications ← reviews ← delivery`, `payments ← shared`; `domain/` never imports `services/`/`repositories/`/`infra/`; services never import another feature's repository.
- Pricing lives in `jobs/domain` (Job owns frozen price; payments receives amounts only).

## D20 — Code quality tooling (scoped to packages/** + new controllers; legacy src/ excluded)

- **Node 22 LTS** pinned (`.nvmrc`, `engines`). npm workspaces.
- **TypeScript** `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`, `verbatimModuleSyntax`, `isolatedModules`, target/lib ES2022, module ESNext, moduleResolution Bundler, `"type": "module"`. Plus `tsconfig.domain.json` (D19).
- **ESLint 10 flat config + typescript-eslint `strictTypeChecked`** (ESLint 9 is end-of-life; see D25); errors: `switch-exhaustiveness-check`, `no-explicit-any`, `no-non-null-assertion`, `no-floating-promises`, `explicit-module-boundary-types`, `consistent-type-imports`, `only-throw-error`, `import-x/no-default-export`, `import-x/no-cycle`; **`import-x/no-restricted-paths` zones** for D19 rules (see D25).
  - `**/domain/**`: `no-restricted-imports` (firebase*, firebase-admin*, next*, react*, stripe, @paypal/*, genkit*, @genkit-ai/*, node:*, fs, crypto, path, http, https); `no-restricted-syntax` (`Date.now()`, argument-less `new Date()`, `Math.random()`, `console.*`); `eslint-comments/no-use` (no disable comments).
- **Prettier** (defaults) + `eslint-config-prettier`.
- **Vitest 4 workspace** (projects `occc`, `core`) — corrected from 3 in D23. Coverage v8 **100% lines/branches/functions/statements on `**/domain/**`**; `v8 ignore` banned in domain.
- **fast-check** property tests: postings sum to zero; OCCC invariant under candidate/reviewer permutation; Winning Trio = argmax of all trios; random event sequences never leave a machine's state set.
- **Stryker** mutation testing on `**/domain/**`, break threshold **85%**, in CI.
- **lefthook**: pre-commit prettier + eslint on staged; pre-push typecheck + unit tests.
- **GitHub Actions** on PR: install → lint → typecheck (both configs) → test+coverage → Stryker. Required to merge.
- `knip` deferred until the legacy deletion pass is done.

## D21 — Domain code conventions: machine kit, errors, primitives

- **Machine kit** (`shared/domain/state-machine.ts`): each machine exports `<X>_STATES` (as const), `<X>_EVENTS`, `<X>_TRANSITIONS` table rows `{ from: readonly S[], event: E, to: S, actors: readonly ActorKind[] }` (`satisfies readonly TransitionRow<S,E>[]`), and `<X>_MACHINE = defineMachine(name, states, transitions)`. `assertTransition(machine, from, event, actor)` throws `IllegalTransitionError` (no row) or `ActorNotAllowedError`. Idempotent self-transitions (Transaction) are explicit rows.
- **Commands**: one exported pure function per event, e.g. `approveJob(job, input, actor, now): Job`. Calls `assertTransition`, checks guards (→ `GuardViolationError` with codes), returns a **new** object (never mutates). Entities are deeply `Readonly`.
- Tests generated from the table: every row passes; every `(state × event)` not in the table throws `IllegalTransitionError`; every disallowed actor throws `ActorNotAllowedError`.
- **Actor** = `{ kind: 'client'|'professional'|'reviewer'|'admin'|'system', userId: UserId | null }`. Domain also checks **ownership** (client events require `actor.userId === job.clientId`; professional events require owning the Application; reviewer events require owning the Assignment) → `ActorNotAllowedError`.
- **Errors** (`shared/domain/errors.ts`): abstract `DomainError { code, message, details }` → `IllegalTransitionError { machine, from, event }`, `ActorNotAllowedError { machine, event, actorKind }`, `GuardViolationError { violations: string[] }`, `ValidationError { issues: { path, code }[] }`, `InvariantViolationError { invariant }`. Stable string `code`s; never match on messages.
- **Commands throw; rules/queries return data** (`checkReviewerEligibility → { eligible, reasons }`, `refundDueOnCancel → boolean`, `decidePoolSettlement → 'start-panel' | 'extend' | 'request-decision' | 'cancel-refund'`, etc.). No Result/Either library.
- **Primitives** (`shared/domain`): `Instant` = branded epoch-ms UTC number, passed as `now` (domain never reads the clock); helpers `addMinutes/addHours/addDays/isAfter/isBefore`. `Rng { nextFloat(): number }` injected; domain ships seeded `mulberry32(seed)`. Branded ids (`UserId`, `JobId`, `ApplicationId`, `ReviewAssignmentId`, `ReviewId`, `TransactionId`, `PostingId`, `IntakeQueueEntryId`, `RoleId`, `QuestionVersionId`, …); domain **never generates ids**. `Money` helpers `money/add/subtract/isNegative/equals`; mixed currency → `InvariantViolationError`.
- Domain has **zero runtime deps** except `@sieve/occc`. No zod in domain (zod parses input shape at controllers).

## D22 — Job Policy snapshot & Panel Decision records

**(a) Job Policy**
- One typed `PlatformSettings` (every tunable + default), validated on save, versioned (`settingsVersion`).
- On `approve`, the Job snapshots `job.policy: JobPolicy` + `settingsVersion` (same step as pricing freeze). All per-Job rules read `job.policy`, never live settings.
- `JobPolicy` fields: `applicationWindowDays, extensionDays, clientDecisionDays, screeningSessionMinutes, minimumProceedPool, maxPanelPool, questionCount, passMark, acceptanceWindowHours, reviewDeadlineHours, reviewAcceptance ('auto'|'manual'), acceptanceReviewHours, minAssessedQuestions, aggregationMethodVersion ('aggregation-v1'), agreementMethod ('candidate'|'item'), occcThreshold, inconclusiveGraceHours, availabilityResponseHours, reconfirmationAlertHours, paymentWindowDays`.
- Live (not snapshotted) platform-wide settings: `maxActiveEvaluations`, `seatHoldMinutes`, payout settings.

**(b) PanelDecision replaces participation events**
```
PanelDecision {
  id, jobId, stage: 'initial' | 'expanded', decidedAt,
  reviewerIds: UserId[],            // all evaluated (3 or 5) — array-contains queryable
  initialReviewerIds: UserId[],     // the first three
  reviewerAssignmentIds: ReviewAssignmentId[],
  trios: { reviewerIds: [UserId,UserId,UserId], occc: number | null, flags: ('no-variance')[] }[],  // 1 or 10
  decidingReviewerIds: UserId[],    // [] when none
  concordant: boolean,
  excludedApplicationIds: ApplicationId[],
  outcome: 'concordant' | 'expanded' | 'admin-approved' | 'admin-selected-trio' | 'grace-expired' | 'cancelled',
  selectionReason: string | null,   // admin-selected-trio
  methods: { aggregationMethodVersion, agreementMethod, occcThreshold },
  ci: { lower, upper, method: 'bca', seed, resamples } | null
}
```
- Immutable; **at most one per (Job, stage)**. `initial` is written when the initial panel resolves (outcome `concordant` or `expanded`). `expanded` is written when the expanded panel is **finally** resolved (`concordant`, or after escalation: `admin-approved` / `admin-selected-trio` / `grace-expired` / `cancelled`). While escalated, the pending computation (trios, reason, deadline) lives on `job.escalation`, not in a PanelDecision.
- `too-few-assessable` escalations write the decision for their stage with `decidingReviewerIds` = the evaluated trio if the Admin delivers, or `[]` + `cancelled`.
- Reviewer stats derived at read time from `panelDecisions where reviewerIds array-contains R`: expansion rate (stage initial, outcome expanded), not-in-winning-trio rate (stage expanded, R ∉ decidingReviewerIds), agreement rate (R ∈ deciding, excluding admin-selected-trio & cancelled), inconclusive involvement, initial-vs-expansion role, and per-reviewer OCCC drag (mean OCCC of trios with R vs without).
- Glossary: **Panel Decision**, **Job Policy** added.

## D23 — OCCC port & wrapper

- `git mv ssm/ssm packages/occc` (history kept). Source + tests **byte-for-byte unchanged**; add only `package.json` (`@sieve/occc`, deps: `jstat`), `index.ts` (exports `computeOCCC`, `multipleReviewersOCCC`, `twoReviewersOOCCC`, `percentileBootstrap`, `bcaBootstrap`, types), `tsconfig.json` (`strict` only), vitest project config. Delete `ssm/ssm/package-lock.json`, `node_modules` if present (workspace root lock governs). Keep `example_compute_occc.ts` excluded from tests/coverage.
- Baseline verified: 64/64 tests pass on Vitest 4.1 in isolation.
- `packages/occc` excluded from strict tsconfig flags, strict ESLint, coverage thresholds, and Stryker. Its guarantee = its own suite green, unchanged.
- **Vitest 4** for the whole workspace.
- Wrapper `packages/core/src/features/reviews/domain/agreement/occc.ts` — the **only** importer of `@sieve/occc`:
  - `occcPointEstimate(matrix: ScoreMatrix): { value: number | null; flags: readonly 'no-variance'[] }` → `multipleReviewersOCCC`; non-finite → `{ value: null, flags: ['no-variance'] }`.
  - `occcConfidenceInterval(matrix, { seed = 1001, resamples = 2000, confLevel = 0.95 }): { lower: number; upper: number }` → `computeOCCC(input, confLevel, 'y', 'bca', seed, resamples)`.
  - Validation before any call: rectangular; `rows >= 2`; `cols === 3`; all cells finite → else `InvariantViolationError`. The library's missing-value row dropping is therefore unreachable.
- Wrapper tests: equals library `point_estimate` on ported fixtures; trio subsets of a 5-col matrix equal OCCC of extracted columns; property: row/column permutation invariance; all-equal → null + no-variance; bad shape / non-finite throws; CI reproducible for same seed.

## D24 — Deliverable format & feedback loop for a weak implementer (quantised Qwen ~27B)

- Folder `.scratch/backend-rewrite/issues/01-domain-core/`: `SPEC.md` (authoritative reference), `00-README.md` (rules, commands, definition of done), `task-01 … task-10` (self-contained, ordered), `acceptance/<task>/…test.ts` (pre-written tests), `tools/verify-task.sh`.
- **Feedback loop**: every task ships acceptance tests grouped by numbered subtasks (`describe('T05.3 …')`); agent copies them into place, runs `npx vitest run -t "T05.3"` per subtask, then `npm run verify:task -- 05` for the whole task (checksum: acceptance tests unmodified; tsc both configs; eslint; task tests; coverage on the task's domain folder). PASS/FAIL summary printed.
- Acceptance tests are validated against a private reference implementation (author's scratchpad) so every test is satisfiable and every signature compiles.
- Prompt style: imperative, single path, per-task "Do NOT" list, one fully worked example per pattern, exact signatures inline.
- `issues/01-domain-core.md` rewritten to point at the folder; PRD updated; affected issues (04, 06, 08–13, 15, 17) get a `## Comments` note listing changes (not rewritten now).

## D25 — Adjustments made while building and validating the kit

- **Tool versions (pinned):** TypeScript 5.9.3 (TS 7's native compiler is not yet supported by typescript-eslint), ESLint 10.11.0 (9 is end-of-life; the repo's `legacy-peer-deps` makes `eslint-config-next`'s ≤9 peer harmless), typescript-eslint 8.71.0, Vitest 4.1.11, Prettier 3.9.9, fast-check 4.10.2, Stryker 10.0.0, lefthook 2.1.14.
- **Boundaries:** enforced with `import-x/no-restricted-paths` zones (generated in `eslint.config.mjs`) instead of `eslint-plugin-boundaries`; validated by a lint canary in `verify-task 01`.
- **Seats** live in `jobs/domain/seats.ts` (the counters are Job fields); the Intake Queue machine stays in `applications/domain`.
- **Commands touching two aggregates return both** (`{ application, job }`, `{ entry, job }`).
- **ReviewAssignment acceptance events** split into `commit` / `join-review` / `stand-by` so `(from, event)` stays unique; `acceptInvitation` picks the event.
- **`Currency`** is a `string` validated against `SUPPORTED_CURRENCIES = ['USD']` (a one-member literal union made every currency check a lint error).
- **PanelDecision**: at most one per (Job, stage); an escalated panel's pending data lives on `job.escalation` until resolved (D22 refined). Trio flags: `no-variance | too-few-assessable`.
- **Deciding trio fallback**: no finite-OCCC trio → lexicographically first trio with enough assessable Applications; none → the trio with the most assessable Applications.
- **Kit mechanics:** skeleton files generated from a private reference implementation (types, tables, constants, JSDoc verbatim; bodies `throw notImplemented(...)`); acceptance tests `*.acceptance.test.ts` + `test-support/` are checksum-protected; implementer tests go in `*.extra.test.ts`; `npm run task:start -- NN` / `npm run verify:task -- NN`.
- **Validation:** full end-to-end dry run in a clone of the repo — tasks 01→10 red-then-green, legacy app typecheck unchanged (0 errors), 780 tests, 100% domain coverage, Stryker 95.44%.

## D26 — Free pilot via Fee Waiver; Reviewers still paid (2026-10-08, after issue 01 tasks 01–10)

Product change: the pilot/MVP is **free for Clients**, designed so Sieve can charge later. Overrides the pilot
spec's "When to charge" and the refund rules for Jobs under a waiver (D1 precedence: this decision wins over
the 26 Sep pilot spec until the founder amends it). Grilling session outcome:

- **Waive, don't zero.** The Evaluation Fee keeps its list price; a **Fee Waiver** on the Pricing Schedule
  (`waiver: { program: 'pilot' } | null`) makes the amount due zero. Rejected: removing fees from the domain
  (re-adding later = rebuilding tested work) and a $0 price (same code cost, but loses the price anchor and
  "revenue forgone" data, and empties the meaning of Evaluation Fee).
- **Automatic, schedule-wide.** The waiver applies to every Job approved under the schedule — no per-Job or
  per-Client Admin decision, no per-Client cap. Frozen on the Job with its prices (D2), so ending the pilot
  (publishing a schedule with `waiver: null`) never affects approved Jobs.
- **Reviewers are paid** through the platform at the schedule's per-reviewer rates (spec: $155 Standard,
  $260 Senior → $465–$775 / $780–$1,300 per panel). The ledger already funds Review pay from
  `sieve:reviewer-expense`, independent of revenue. Pilot rates may be lowered later as a data change.
- **Publish at approval.** A waived Job is approved and published in one service transaction (no Client
  confirmation step); `publishJob` takes `{ settlement: 'paid' | 'waived' }` and the domain checks it
  against the frozen pricing. The Job machine is unchanged. Waived Jobs never expire unpaid.
- **No refund is ever due under a waiver.** `refundDueOnCancel` → false, so `refundDue: true` keeps meaning
  "real money must go back". Client-facing "full refund" copy becomes "cancel" for waived Jobs.
- **Client checkout is still built in month one** (agreed deliverable with the founder): issues 04/05/06/12/13
  keep their money scope; the golden path (17) runs under both a waived and a paid schedule.
- **Delivery:** issue 01 task 11 on the same branch (kit format, acceptance tests, new versions of four
  earlier acceptance files; `verify-task.sh` compares each file against its latest task version).
- No ADR: the waiver is a settings change to reverse, so it fails the "hard to reverse" test.

## D27 — No Insufficient Evidence; every Response is a justified 1–5 score (2026-10-31, stakeholder feedback)

Product change: Reviewers may no longer answer "Insufficient Evidence / Unable to Assess". They must give their
best-judgement 1–5 score on the evidence in front of them, even when there is almost none (a low score with a
justification saying so). Overrides `sieve_reviewer_assessment_framework_v1.md` §2.3, §6 and §7 (D1 precedence:
this decision wins until the founder amends the framework). The pilot spec does not conflict.

- **Why (beyond stakeholder preference):** with IE, Candidate Scores of the same Application average different
  question sets per Reviewer, so OCCC partly measures omission rather than disagreement; the item matrix loses rows
  per trio; and a **total** aggregation (stakeholder change, decided below) is undefined without imputation, which the framework forbids
  (IE ≠ 1). With every question always scored, total/mean/median are all well-defined and both matrices are complete.
- **Response** = `{ questionVersionId, score: 1..5, justification }`; justification required on every Response
  (acceptance rules: D28). Term **Justification** (code field renamed from `rationale`); "rationale" is reserved for
  the combined rationale shown to the Client at Delivery.
- **Removed from the domain (the whole exclusion chain):** `'insufficient-evidence'` response value; `unassessable`
  Candidate Score result; `minAssessedQuestions` (PlatformSettings + JobPolicy); `splitAssessable` exclusion and
  `excludedApplicationIds` (matrix, ranking, PanelDecision, TrioEvaluation); item-matrix row dropping
  (`droppedItemCount`); trio flag `too-few-assessable` and the two `selectDecidingTrio` fallbacks that exist only
  for it; Job escalation reason `too-few-assessable`, cancellation reason `too-few-assessable`, disclosure
  `insufficient-evidence`; Application transition `in-review → excluded` and the terminal state `excluded`;
  `insufficientEvidenceCount` / `meanScore: null` in the client summary.
- **Kept:** `no-variance` (three Reviewers can still give identical scores); `escalated` now has the single reason
  `inconclusive-panel`.
- **Deferred:** an optional non-scoring "evidence limited" flag on a Response (machine-readable research signal).
  Addable later without changing any computation; until then the Justification text carries it.
- **Content follow-up (founder, not blocking issue 01):** the score-1 anchor of all 24 questions and the §6
  reviewer instruction say a low score is *not* missing evidence — they must be reworded before the first real
  review. Proposed general rule for score 1: "the evidence shows little or no demonstrated capability for this
  competency, including when no relevant evidence was submitted; say which in your justification." Rubric content
  is data, so this blocks no code. No issue currently owns loading rubric content — noted on issue 09.
- No ADR: reversible by re-adding a response value (the deferred flag path is cheaper still).

## D28 — Review acceptance criteria: justification on every Response (2026-10-31)

- **Gate 1 — completeness at submit** (`validateReviewSet`, ValidationError, nothing persisted, Reviewer fixes
  and resubmits): one Review per pool Application; every rubric question answered exactly once; score 1–5; and
  **every Response carries a Justification** of at least `minJustificationChars` characters after trimming
  (new JobPolicy setting, default **40**, range 1–500) and at most `JUSTIFICATION_MAX_CHARS = 2000`.
  Issue codes per `[reviews.<applicationId>.<questionVersionId>]`: `justification-required` (blank),
  `justification-too-short`, `justification-too-long`. Plus the existing `now <= reviewDueAt` guard.
- **No duplicate-text rule.** Repeated justifications are legitimate across questions; copy-paste across
  candidates is a quality signal for manual acceptance / reviewer stats later, derived from the saved Reviews.
- **Gate 2 — quality acceptance unchanged** (D10): `reviewAcceptance` `'auto'` in the pilot, `'manual'`
  available (Admin 24h, timeout → auto-accept); reject needs a reason, unpaid, backfilled.

## D29 — Source data: Reviews and Evidence Packages are kept permanently (2026-10-31)

"Source data" = the raw Reviews (every Response's score + Justification, from every Reviewer) and the Evidence
Packages they scored — enough to recompute or audit any Candidate Score, OCCC, ranking or client summary.

- **`Review.evidencePackageId`** (new, issue 01): copied at `validateReviewSet` from the Application; invariant
  `evidence-package-mismatch` / guard if the Application has no frozen package. Satisfies the framework's
  ReviewSnapshot (role version + question versions + evidence package + responses).
- **Retention rule:** every Review that passes completeness (D28) is stored permanently — whether its Assignment is
  later accepted or rejected, the Job cancelled, or the Application withdrawn. Only *accepted* Reviews feed
  decisions and pay (unchanged).
- **Evidence Package** is immutable once frozen at Screening pass and kept permanently (issue 08). Account deletion
  must anonymize it, never delete it (it is already sanitized).
- **Append-only repositories:** the Review repository (issue 09) and Evidence Package repository (issue 08) expose
  no update or delete methods — the same rule as the ledger (D13, now written into issue 12). Corrections are a
  separate audited record (post-pilot, D10).
- **Wording reconstruction** relies on question content being versioned and never overwritten (framework §4) — a
  rule for whichever issue loads rubric content.
- **Out:** drafts from stepped-down/removed Reviewers (unpaid, incomplete); autosave is issue 09 UX. A research
  export of Reviews is an admin feature (issue 15), not issue 01.

## D30 — Aggregation: Candidate Score = total; Panel Score configurable total | mean | median (2026-10-31)

Stakeholders asked for "total instead of mean", generalised to options. There are two aggregation levels:

- **Candidate Score (per Review): fixed at the total** of the rubric's question scores (8–40 for 8 questions).
  Not configurable: with every question always scored (D27), mean = total / question count, so the choice is
  cosmetic; a per-Review median of 8 ordinal scores discards information and would coarsen the OCCC matrix.
- **Panel Score (per Application, across the deciding trio): `panelAggregation: 'total' | 'mean' | 'median'`**,
  default **`'total'`** (24–120). JobPolicy setting, frozen at approval, recorded on every PanelDecision.
- **Equivalences (documented so nobody re-litigates them):** with a fixed question count and a fixed trio size,
  total and mean give identical rankings at both levels, and OCCC is invariant to multiplying every cell by one
  constant — so total vs mean changes only the displayed scale. **Median** genuinely changes outcomes (ignores one
  outlier Reviewer).
- **Versioning:** `aggregationMethodVersion: 'aggregation-v1'` is replaced by `aggregation-v2`
  `{ candidateScore: 'total', panel: 'total' | 'mean' | 'median' }`; the agreement matrices read Candidate Scores
  (candidate mode) or raw scores (item mode) exactly as before.
- **Ties become exact and common:** totals and medians of integer totals are integers, so the float epsilon in
  ranking goes away (mean still needs it). Tie handling: D31.
- Glossary: **Panel Score** added; "total" no longer an avoided word for Candidate Score.

## D31 — Tie handling: break-by-spread | keep-ties (2026-10-31)

`tieHandling: 'break-by-spread' | 'keep-ties'` — JobPolicy setting, default **`'break-by-spread'`**, recorded on
every PanelDecision. Spread = population standard deviation of the deciding trio's three Candidate Scores.

- **Ranking is competition ranking** (1, 2, 2, 4): Applications with equal ordering keys share a rank.
  - `break-by-spread`: key = (Panel Score desc, spread asc). Applications equal on both **share a rank** — the
    applicationId tie-break is removed (it silently excluded a candidate at random).
  - `keep-ties`: key = Panel Score desc only; spread is reported, never used for ordering.
- **Shortlist membership:** every ranked Application with `rank <= target`, target = `min(openings + 2, pool)`.
  A tie straddling the cut-off includes every tied Application — **no overflow cap** (a cap reintroduces an
  arbitrary cut; the 12-seat pool bounds the worst case). Within the Shortlist, display order among equal ranks is
  applicationId (presentation only, never membership).
- **Disclosure `tied-at-cutoff`** when the Shortlist exceeds the target because of a tie.
- Equality: exact for `total`/`median` (integers); `|Δ| < 1e-9` for `mean` and for spread.
- Winning Trio tie-break (OCCC ties among trios, D11) is unrelated and unchanged.

## D32 — Availability Reconfirmation removed; the final ranking goes straight to Delivery (2026-10-31)

Stakeholder change to shorten the pipeline. Overrides the pilot spec's "Availability confirmed before delivery" and
"ranked top 3, with availability reconfirmed" (D1 precedence, until the founder amends it). Supersedes D12's
reconfirmation half (withdrawal rules stay) and D4's reconfirmation bullet.

- **Job machine → 12 states:** `confirming-availability` and the `deliver` event removed. `resolve`
  (in-review, expanded-review), `approve-ranking`, `select-trio`, `grace-expired` (escalated) go **directly to
  `delivered`** (which sets `deliveredAt`, Shortlist, disclosures). `cancel` no longer lists
  `confirming-availability`.
- **Application machine → 8 states** (`screening`, `qualified`, `in-review`; terminal `screening-failed`,
  `shortlisted`, `not-shortlisted`, `withdrawn`, `voided`): `ranked`, `reconfirming`, `confirmed`, `unavailable`
  removed (`excluded` already removed by D27). Delivery events from `in-review`: **`shortlist`** → `shortlisted`,
  **`pass-over`** → `not-shortlisted` (two names because `(from, event)` must be unique); both set `rank` and
  `finalScore` (Panel Score). `withdraw` / `void` from `screening | qualified | in-review`. Fields
  `reconfirmation`, `unavailableReason`, `exclusionReason` removed.
- **Delivery domain:** `reconfirmation.ts` deleted. `buildShortlist` = the deciding ranking minus Applications
  withdrawn after Panel Start, then the D31 cut-off rule on the remaining ranks (withdrawn ones vacate their place;
  the next-ranked moves up).
- **Kept:** `ranking-exhausted` disclosure (Shortlist short because withdrawals emptied the ranking); cancellation
  `no-available-candidates` (system, refund due unless waived) when no ranked Application remains.
- **Settings removed:** `availabilityResponseHours`, `reconfirmationAlertHours`.
- **Accepted risk:** availability is only declared at Screening; up to ~3 weeks can pass before Delivery.
  Mitigations (no new state, no wait):
  1. Panel Start notification to every qualified Professional: "your application is with the panel — withdraw now
     if you are no longer available" (issues 10/11, service + notification only).
  2. Hire Outcome gains optional per-shortlisted `unavailableWhenContacted: ApplicationId[]` (⊆ shortlisted) so the
     research data measures the cost of this removal.
- Glossary: **Availability Reconfirmation** retired.

## D33 — Candidate Report: show as much as possible at Delivery (2026-10-31)

Stakeholders want the Client to see as much as possible for now, scaling back later. **Reverses D9's "individual
Reviewer scores never shown to the Client"** (settles the pilot spec's "we can debate this").

Per shortlisted Application, `buildCandidateReport(…)` (replaces `summarizeForClient`) returns:
1. rank (competition rank, `tied` flag) + Panel Score with its scale (method, max possible);
2. each **deciding** Reviewer's Candidate Score under an anonymous label `A | B | C` — labels assigned once per Job
   (sorted deciding reviewer ids), consistent across all candidates;
3. spread (population std dev), min, max of those Candidate Scores;
4. per question (rubric display order): competency, each labelled Reviewer's score, panel total / mean / median,
   spread;
5. every Justification verbatim, by question and label;
6. panel facts from the PanelDecision: OCCC, threshold, concordant, stage (expanded → "best-agreeing 3 of 5
   decided"), CI if present;
7. pipeline facts: Qualified Pool size, applicants screened, the candidate's Knowledge Check score / question count;
8. (service) rate vs budget — already unblinded at Delivery;
9. the Job's Disclosures;
10. `narrative: { rationale, strengths[], risks[] } | null` — **deferred, always null in the pilot** (an Admin
    writing it would add a pre-Delivery step, against D32; a later LLM summary fills it without a domain change).

Never shown: Reviewer identities, non-deciding (expansion/outside-Winning-Trio) Reviewers' work, the full ranking,
non-shortlisted Applications. Reviewers must be told at onboarding/invitation that Clients read their
Justifications (issue 07/09 copy). Glossary: **Candidate Report** added.

## D34 — Volunteer Reviewers: Volunteer Agreement, frozen on the invitation, no Posting (2026-10-31)

Some pilot Reviewers will review for free. "Free" is never a $0 price (same principle as the Fee Waiver, D26):
`reviewerPayout` stays positive on the Pricing Schedule and Postings stay non-zero.

- **Volunteer Agreement** on the Reviewer (standing, not per invitation):
  `{ program: string, termsVersion: string, agreedAt: Instant, recordedBy: 'reviewer' | 'admin', revokedAt: Instant | null }`.
  Created only from the Reviewer's explicit consent — a dedicated agreement email linking to a confirmation page
  with an "I agree" button (never a bare GET link: mail scanners prefetch links) — or by an Admin on a recorded
  consent. The Reviewer never toggles it in a settings form.
- **Revocation is Admin-only** (on the Reviewer's request). The volunteer's freedom is to decline invitations (never
  penalised) or step down (unpaid, as for anyone) until the revocation is done. This keeps Sieve from owing money it
  did not plan for.
- **Frozen on the invitation**, not at commit: `inviteReviewer` copies `payoutWaived: boolean` onto the new
  Review Assignment from the agreement active at that moment. Sieve's offer *is* the terms: the invitation and the
  commit page state "volunteer review (agreed on …)", and revoking only affects later invitations. An activated
  standby keeps its invitation's terms; Expansion and backfill invitations are new Assignments and read the agreement
  afresh.
- **Pay:** `accept` and `release-paid` transitions are unchanged (stats, panel, concordance all identical). The
  pay rule lives in the **reviews** domain — `payDueFor(assignment, job): Money | null` (the Job's frozen
  `reviewerPayout` for a paid `accepted`/`released-paid` Assignment; `null` when `payoutWaived` or unpaid) — and the
  service builds `postReviewAccepted` / `postAssignmentCancelledPaid` only for a non-null amount. The payments
  domain is unchanged (it may import only `shared`, D19, so it cannot see an Assignment). The Job's frozen
  `reviewerPayout` remains the list value, so donated value is reportable. *(Corrected while sketching the PRD
  modules: an earlier draft put a `payout-waived` guard in the posting builders.)*
- **No effect on Reviewer Eligibility or selection**; Clients cannot tell volunteers from paid Reviewers. Volunteers
  need no payout onboarding (Stripe Connect) to commit.
- **Outside code:** founder/legal check that Reviewer terms cover unpaid volunteering in the Reviewers' jurisdictions.
- No ADR: a data flag with an obvious undo.

## D35 — Adjustments made while implementing D27–D34 (issues 19–24, 2026-10-31)

- **Escalation is the Inconclusive Panel only** (issue 19): with `too-few-assessable` gone, `escalate` is legal
  only from `expanded-review`; the escalation record drops `reason` and `stage`; an initial Panel Decision is
  only `concordant` or `expanded`.
- **Response field names:** `score` (was `value`, issue 19) and `justification` (was `rationale`, issue 20).
- **`panelScore`** replaces `finalScore` on ranking entries and Applications (issue 22).
- **Application machine has 8 states**, not 9 as first written in D32 (13 − `excluded` − `ranked` −
  `reconfirming` − `confirmed` − `unavailable`).
- **Delivery inputs** (issue 24): every resolution command takes `{ shortlist: { shortlistedCount, target } }`;
  `shortlistDisclosures` (jobs domain) is the single rule for `tied-at-cutoff` / `ranking-exhausted`, used by both
  the Job and `buildShortlist`. Shortlist members' ranks are recomputed among the Applications remaining after
  withdrawals. `rankingFinalizedAt` and `deliverJob` are removed (Delivery happens at resolution).
- **Evidence Package error name** (issue 21): D29's invariant `evidence-package-mismatch` was implemented as
  `evidence-package-missing` (the only failure is a pool Application without a frozen package).

## D36 — Implementation kit retired (2026-10-31)

The issue 01 kit (D24: task files, skeletons, checksum-protected acceptance copies, `start-task.sh` /
`verify-task.sh`, setup scripts, lint canary) existed so a small local model could implement the domain core
step by step. Implementation is now done with a strong model, so the kit is removed. It is preserved at git tag
`issue-01-kit`.

- **Kept:** the spec, moved to `.scratch/backend-rewrite/domain-core-spec.md` and maintained with the code; the
  OCCC byte-identity check (D23), moved to `packages/occc/integrity/` as `npm run check:occc` and added to the
  `backend-core` CI workflow.
- **Gates are the plain scripts** (as CI already ran them): `typecheck:core`, `lint:core`, `format:check:core`,
  `check:occc`, `test:coverage` (100% domain), `test:mutation` (≥ 85%). The `task:start` / `verify:task`
  scripts are gone.
- The tests in `packages/core` and `test-support/` are ordinary maintained code (no "do not edit" rule). Test
  files are renamed `*.acceptance.test.ts` → `*.test.ts`, and `describe` blocks are named after the unit or
  behaviour under test (the kit's `Txx.y` subtask ids are gone).

## D37 — Code review fixes (2026-11-30)

A two-axis review of `issue-01-domain-core` (standards + spec) led to:

- **A wrong actor is always `ActorNotAllowedError`.** Commands outside the transition table use
  `assertCommandActor(machine, command, actor, kinds, ownerId?)` with the command name in `event` (spec §4.1);
  the `only-…` guard codes are gone. Issue 02 maps `actor-not-allowed` to 403 and `guard-violation` to 409, so
  the error class is part of the API. Event parameters are `NoInfer<E>`, so a removed event no longer compiles
  (the leftover `'deliver'` in `recordHireOutcome` is what prompted it).
- **`refundDueOnCancel` takes the `JobCanceller`** (client | admin | system) instead of an `Actor`; its
  unreachable `actor:not-allowed` error is gone.
- **The Shortlist recomputes `tied`** with the ranks (`rankingWithout` in `ranking.ts`), so a withdrawal that
  breaks a tie is not reported as tied in the Candidate Report.
- **Panel Decisions match the deciding trio by its Reviewers** (`isSameTrio`), not by object identity, and keep
  the evaluated trio; `PanelDecisionTrio` is replaced by `TrioEvaluation` (same stored fields).
- **Small consolidations:** `EvidencePackageId` brand; `isBlank` in `shared/domain/text.ts`;
  `paymentWindowClosesAt` shared by the sweep rule and `expireUnpaidJob`; `isConcordant` shared by panel
  resolution and Panel Decisions; one private helper for provider-event idempotency; `ScoringMethods` names the
  method fields a Panel Decision records (stored shapes unchanged).
- **D20 property tests added:** Winning Trio = argmax of all trios; random event sequences never leave a
  machine's state set (in the machine-table harness, so every machine gets it).
