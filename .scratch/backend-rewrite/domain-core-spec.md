# Domain core: specification

What `packages/core` and `packages/occc` do now — the consolidated reference for the domain core. Decided in
the grilling sessions recorded in
`.scratch/backend-rewrite/domain-core-decisions.md` (D1–D26; amended after stakeholder feedback by D27–D34, PRD
A12–A15, issues 19–26). Vocabulary is defined in `CONTEXT.md`;
architecture decisions in `docs/adr/0001`–`0005`. Where this file and older documents disagree, this file
wins for the domain core. Keep it in step with the code: any change to domain behaviour updates this file.

---

## 1. Scope

**In scope:** pure TypeScript domain logic in `packages/core` (shared primitives, five state machines,
commands, business rules, money ledger, concordance/ranking) and the port of the OCCC library into
`packages/occc`; plus the tooling that enforces quality (TypeScript, ESLint, Prettier, Vitest, Stryker,
lefthook, CI).

**Out of scope (later issues):** services, repositories, Firestore, auth/Principal, payment providers,
webhooks, notifications, Cloud Functions, UI, seed data, rubric/question-bank content.

## 2. Product rules in one page

- A **Client** creates a **Job** (1–3 openings, budget, skills, rubric role, requested **Panel Tier**).
  Sieve's **Job Classification** approves it (Admin in the pilot; an automated classifier later), sets a
  **Minimum Tier**, freezes the price and the **Job Policy**. The Client's tier must be ≥ Minimum Tier.
- The Client owes the flat **Evaluation Fee** for the tier (never a percentage). Paid → the Job is
  published and the **Application Window** opens (7 days). When the Pricing Schedule carries a
  **Fee Waiver** (the free pilot), nothing is owed: the Job is published at approval, never expires
  unpaid, and is never refunded. Reviewers are paid either way.
- **Professionals** apply by starting **Screening** (Eligibility Checks + a 10-question Knowledge Check
  from the role's Question Bank; pass mark per role, default 5/10; one attempt). Passing puts the
  Application in the **Qualified Pool**, capped at 12 **Seats**. When all Seats are occupied,
  Professionals join a FIFO **Intake Queue** and get a 60-minute **Seat Hold** when a Seat frees.
  A candidate never spends effort that can be thrown away (no waitlist).
- At **pool settlement** (window close + 30 min): pool ≥ openings+4 → **Panel Start**; smaller → extend
  once (7 days); still smaller → Client decides to proceed (pool ≥ 4) or cancel with a full refund
  (automatic refund after 7 days of silence). Pool full (12) → Panel Start immediately.
- Sieve invites a **Reviewer Panel** (3 panelists + 1 standby) at publication; 24h to accept
  (**committed**). From Panel Start each reviewer has 72h. Missed deadline → **removed**; the standby or a
  new invitee replaces them. A reviewer may **step down** (unpaid).
- Each **Review** scores every rubric question 1–5 — there is no "unable to assess" answer; thin or
  missing evidence earns a low score (D27). A complete
  submission is **accepted** automatically (or by an Admin when manual acceptance is on). Only accepted
  Reviews count and are paid (fixed per-tier payout), regardless of agreement.
- **Concordance:** OCCC of the three initial reviewers' Candidate Scores. ≥ 0.7 → concordant → ranking.
  Below → one **Expansion** to five reviewers; the **Winning Trio** (best of 10 trios) decides. Still
  below → **Inconclusive Panel** escalated to an Admin for 24h (approve / select another trio / cancel with
  refund); at expiry the Winning Trio's ranking is used. No Application is ever excluded from a ranking.
- **Straight to Delivery (D32):** once the ranking is final, the Shortlist — the top `min(openings+2,
  ranked)`, every Application tied at the cut-off included, Applications withdrawn after Panel Start
  skipped — is delivered at once with the Introductions; there is no availability reconfirmation. Only
  shortlisted Professionals are unblinded. Limitations are **Disclosures**.
- Sieve's service ends at Delivery. **Hire Outcomes** are Client-reported research data.
- **Cancellation:** Client before Panel Start → full refund; after → no refund. System cancellations
  refund. Admin chooses. Under a Fee Waiver no refund is ever due. Reviewers mid-review when a Job is cancelled are paid in full.
- **Money** is a double-entry **Ledger**; Wallet balances are derived; a **Transaction** is one provider
  operation (charge, refund, payout) advanced only by verified provider events, idempotently.

## 3. Package layout (ADR-0005)

```
packages/
  occc/                      @sieve/occc — ported unchanged from ssm/ssm (+ package.json, index.ts,
                             public-api.d.ts, api-conformance.ts). Excluded from strict lint/coverage/Stryker.
  core/                      @sieve/core
    tsconfig.json            strict config (Node types allowed — for future services)
    tsconfig.domain.json     domain-only config: lib ES2022, NO Node/DOM types
    src/
      shared/domain/         brand, errors, ids, instant, money, rng, actor, state-machine, settings, text
      features/
        payments/domain/     transaction (machine + commands), ledger (accounts, postings, balances)
        jobs/domain/         pricing, job (model), job-machine, job-commands, job-rules, seats
        applications/domain/ application (model), application-machine, application-commands,
                             screening, intake-queue (machine + commands)
        reviews/domain/      reviewer (eligibility), assignment(+machine, commands), rubric, review,
                             aggregation, agreement/{occc, matrix}, ranking, panel-resolution,
                             panel-decision, reviewer-stats
        delivery/domain/     shortlist, candidate-report, hire-outcome
        <feature>/index.ts   `export * from './domain';`
      test-support/          shared test fixtures, entity builders and the machine-table harness
```

**Dependency rules (ESLint `import-x/no-restricted-paths`):**
- `shared/domain` imports nothing from features or infra.
- A feature `domain/` never imports `services/`, `repositories/` or `shared/infra`.
- Domain-to-domain imports only through `features/<other>/domain/index.ts`, and only along
  `shared ← jobs ← applications ← reviews ← delivery`; `payments ← shared` only.
- Non-domain layers import other features only via `index.ts` / `domain/index.ts`.
- Only `reviews/domain/agreement/occc.ts` imports `@sieve/occc`.

## 4. Coding conventions

### 4.1 State machines
Each machine file exports `<X>_STATES`, `<X>_EVENTS` (`as const` arrays), the union types, and
`<X>_MACHINE = defineMachine({ name, states, events, terminal, transitions })`. A transition row is
`{ from: S[], event: E, to: S, actors: ActorKind[] }`; `(from, event)` pairs are unique. Terminal states
may only have self-loops (used for idempotent Transaction events).

`assertTransition(machine, from, event, actor)` returns the target state or throws
`IllegalTransitionError` (no row) / `ActorNotAllowedError(reason 'actor-kind')`. Its `event` parameter (and
`assertOwner`'s, `canTransition`'s) is `NoInfer<E>`: only the machine's own events compile.

Commands outside the transition table (creating, editing or deleting a draft, applying, joining the Intake
Queue, inviting a Reviewer, recording a Hire Outcome) check their actor with
`assertCommandActor(machine, command, actor, allowedKinds, ownerId?)`: `ActorNotAllowedError` with the command
name in `event` — `'actor-kind'` first, then `'not-owner'` when an owner is given. Command names: Job
`create`, `edit-draft`, `delete-draft`, `record-hire-outcome`; Application `apply`; IntakeQueueEntry `join`;
ReviewAssignment `invite`. A wrong actor is never a `GuardViolationError` (the controllers map
`actor-not-allowed` to 403 and `guard-violation` to 409).

### 4.2 Commands
One exported pure function per event, e.g. `approveJob(job, input, actor, now): Job`:
1. `const to = assertTransition(MACHINE, entity.status, 'event', actor);`
2. ownership check if the event belongs to a user (`assertOwner(actor.userId === entity.ownerId, …)` →
   `ActorNotAllowedError(reason 'not-owner')`);
3. input validation (`ValidationError` issues `path:code`);
4. business guards (`GuardViolationError` with kebab-case codes; several reported together);
5. `return { ...entity, status: to, <changed fields>, updatedAt: now };`

Commands that change two aggregates return both (e.g. `{ application, job }`) so callers can't forget one.
**Rules and queries return data and never throw for business outcomes** (e.g.
`checkReviewerEligibility → { eligible, reasons }`, `decidePoolSettlement → 'start-panel' | …`).

### 4.3 Errors (`shared/domain/errors.ts`)
| Class | `code` | Extra fields | Use for |
|---|---|---|---|
| `IllegalTransitionError` | `illegal-transition` | machine, from, event | no transition row |
| `ActorNotAllowedError` | `actor-not-allowed` | machine, event, actorKind, reason (`actor-kind`/`not-owner`) | wrong actor or not the owner |
| `GuardViolationError` | `guard-violation` | violations: string[] | business rule blocks the command |
| `ValidationError` | `validation-failed` | issues: {path, code}[] | malformed input |
| `InvariantViolationError` | `invariant-violation` | invariant: string | "cannot happen" / corrupt data |

### 4.4 Primitives
- `Instant` — branded UTC epoch milliseconds; `now` is always a parameter. Helpers `addMinutes`,
  `addHours`, `addDays`, `isBefore` (<), `isAfter` (>), `isAtOrAfter` (≥), `earliest`.
- `Money` — `{ amountMinor: safe integer, currency }`; only `'USD'` is supported (`money()` validates).
  Mixing currencies → `InvariantViolationError('currency-mismatch')`.
- Ids — branded strings (`UserId`, `JobId`, …, `EvidencePackageId`) validated by `asXId()` (non-empty,
  ≤ 200 chars, no `/`, no surrounding spaces). The domain never generates ids.
- `Rng` — `{ nextFloat(): number }` in [0, 1); `mulberry32(seed)` for tests;
  `sampleWithoutReplacement(items, count, rng)`.
- `Actor` — `{ kind: 'client'|'professional'|'reviewer'|'admin'|'system', userId: UserId | null }`.
  `requireUserId(actor)` returns the user id (InvariantViolationError `actor-without-user` for system).
- Text — `isBlank(value)`: null, empty or whitespace-only; the one rule for "required text is missing".

### 4.5 Deadlines and comparisons
"Within the window" means `now <= deadline` (`!isAfter(now, deadline)`); "after the deadline" means
`now > deadline` — except where a doc comment says `>=` (holds, grace periods, payment window:
"at or after"). The doc comment on each function is authoritative.

## 5. Settings (`PlatformSettings`, `JobPolicy`)

`DEFAULT_PLATFORM_SETTINGS` (version 2) and validation ranges (integers unless noted):

| Setting | Default | Valid range | Snapshotted into JobPolicy |
|---|---|---|---|
| applicationWindowDays | 7 | 1–60 | yes |
| extensionDays | 7 | 1–30 | yes |
| clientDecisionDays | 7 | 1–30 | yes |
| screeningSessionMinutes | 30 | 5–180 | yes |
| maxPanelPool | 12 | 7–30 | yes |
| minimumProceedPool | 4 | 3–maxPanelPool | yes |
| questionCount | 10 | 1–50 | yes |
| defaultPassMark | 5 | 0–questionCount | as `passMark` (role override first) |
| passMarks[] `{roleId, passMark}` | [] | passMark 0–questionCount, unique roleId | resolved into `passMark` |
| acceptanceWindowHours | 24 | 1–168 | yes |
| reviewDeadlineHours | 72 | 1–720 | yes |
| reviewAcceptance | `'auto'` | `'auto' \| 'manual'` | yes |
| acceptanceReviewHours | 24 | 1–168 | yes |
| minJustificationChars | 40 | 1–500 | yes |
| aggregationMethodVersion | `'aggregation-v2'` | that value | yes |
| panelAggregation | `'total'` | `'total' \| 'mean' \| 'median'` | yes |
| tieHandling | `'break-by-spread'` | `'break-by-spread' \| 'keep-ties'` | yes |
| agreementMethod | `'candidate'` | `'candidate' \| 'item'` | yes |
| occcThreshold | 0.7 | finite, > 0 and ≤ 1 (decimal) | yes |
| inconclusiveGraceHours | 24 | 1–168 | yes |
| paymentWindowDays | 30 | 1–90 | yes |
| maxActiveEvaluations | 2 | 1–10 | no (live) |
| seatHoldMinutes | 60 | 5–1440 | no (live) |
| version | 2 | ≥ 1 | as `settingsVersion` |

Every per-Job rule reads `job.policy` (frozen at approval), never the live settings.

## 6. Money

- **Pricing:** `PricingSchedule { version, tiers: { standard|senior: { evaluationFee, reviewerPayout } }, waiver: { program } | null }`;
  tiers ordered `standard < senior`. `freezePricing(tier, schedule)` → `JobPricing` (prices + waiver).
  Fees are always positive: "free" is a **Fee Waiver**, never a $0 price. `amountDue(pricing)` = the fee, or
  zero when waived; no Transaction or Posting is ever made for a waived fee (D26).
- **Transaction machine:** `pending → succeeded | failed | cancelled`; replaying the same event on the same
  terminal state is a legal no-op; a replayed provider event id is ignored before any state check;
  anything else throws. Only the `system` actor applies provider events.
- **Ledger:** a `Posting` has ≥ 2 entries, one currency, non-zero integer amounts summing to exactly 0, and a
  deterministic idempotency `key`. Convention: "A → B of X" = entry A `−X`, entry B `+X`.

| Posting builder | From → To | Key |
|---|---|---|
| `postFeePaidByCard` (charge, evaluation-fee, succeeded) | provider clearing → `sieve:revenue` | `fee-charge:{txId}` |
| `postWalletFunded` (charge, wallet-funding, succeeded) | provider clearing → `client-wallet:{uid}` | `wallet-funding:{txId}` |
| `postFeePaidFromWallet` (balance ≥ amount) | `client-wallet:{uid}` → `sieve:revenue` | `fee-wallet:{jobId}` |
| `postReviewAccepted` | `sieve:reviewer-expense` → `reviewer-wallet:{uid}` | `review-accepted:{assignmentId}` |
| `postAssignmentCancelledPaid` | `sieve:reviewer-expense` → `reviewer-wallet:{uid}` | `assignment-cancelled-paid:{assignmentId}` |
| `postPayoutRequested` (payout pending, balance ≥ amount) | `reviewer-wallet:{uid}` → `payout-in-flight:{uid}` | `payout-requested:{txId}` |
| `postPayoutSucceeded` (payout succeeded) | `payout-in-flight:{uid}` → provider clearing | `payout-succeeded:{txId}` |
| `postPayoutFailed` (payout failed) | `payout-in-flight:{uid}` → `reviewer-wallet:{uid}` | `payout-failed:{txId}` |
| `postCardFeeRefunded` (refund, fee-refund, succeeded) | `sieve:revenue` → provider clearing | `fee-refund:{refundTxId}` |
| `postWalletFeeRefunded` | `sieve:revenue` → `client-wallet:{uid}` | `fee-refund-wallet:{jobId}` |

Provider clearing = `provider:stripe-clearing` or `provider:paypal-clearing`. User accounts
(`client-wallet:`, `reviewer-wallet:`, `payout-in-flight:`) may have cached balances; system accounts never.

## 7. Job (12 states; terminal: rejected, delivered, cancelled)

| From | Event | To | Actors |
|---|---|---|---|
| draft | submit | submitted | client |
| submitted | retract-submission | draft | client |
| submitted | return-to-draft | draft | admin, system |
| submitted | approve | awaiting-payment | admin, system |
| submitted | reject | rejected | admin, system |
| awaiting-payment | revert-to-draft | draft | client |
| awaiting-payment | publish | accepting-applications | system |
| awaiting-payment | expire-unpaid | cancelled | system |
| accepting-applications | close-intake | pool-settling | system |
| accepting-applications, pool-settling | start-panel | in-review | system |
| pool-settling | extend | accepting-applications | system |
| pool-settling | request-decision | awaiting-client-decision | system |
| awaiting-client-decision | proceed | in-review | client |
| accepting-applications, pool-settling, awaiting-client-decision, in-review, expanded-review, escalated | cancel | cancelled | client, admin, system |
| in-review, expanded-review | resolve | delivered | system |
| in-review | expand | expanded-review | system |
| expanded-review | escalate | escalated | system |
| escalated | approve-ranking | delivered | admin |
| escalated | select-trio | delivered | admin |
| escalated | grace-expired | delivered | system |

**Pool settlement** (`decidePoolSettlement`, only in `pool-settling`): wait until
`now ≥ applicationsCloseAt + screeningSessionMinutes` and no running sessions/holds; then with
p = passed, n = openings: `p ≥ n+4` → start-panel; extension unused → extend; `p ≥ minimumProceedPool` →
request-decision; else cancel-refund.

**Seats:** occupied = passed + running + held; free = maxPanelPool − occupied; intake open while
`accepting-applications`, `now < applicationsCloseAt`, and passed < maxPanelPool.

**Publication** (`publishJob`, input `{ settlement: 'paid' | 'waived' }`): the settlement must match the
frozen pricing (`fee-not-waived` / `fee-waived`). A waived Job is published in the same step as its
approval, so `isPaymentWindowExpired` is false and `expire-unpaid` is refused (`fee-waived`) for it.

**Refund on cancel** (`refundDueOnCancel(job, by, adminRefund)`, `by` a `JobCanceller`:
client | admin | system): Fee Waiver → always false (an admin may not ask for a refund:
`adminRefund:fee-waived`); otherwise client → `panelStartedAt === null`; system → true;
admin → explicit choice. Cancellation reasons by actor: client `client-request`; system `pool-too-small`,
`client-decision-timeout`, `no-available-candidates` (and `payment-window-expired`
via `expire-unpaid`); admin `inconclusive-panel`, `cannot-deliver`, `policy-violation`, `other`.

**Escalation:** only an Inconclusive Panel escalates (`expanded-review → escalated`); the escalation records
`startedAt`, `deadline` (+ `inconclusiveGraceHours`), and its resolution. Grace expiry delivers the Winning
Trio's ranking (`decideEscalationExpiry → 'deliver-ranking'`).

**Delivery (D32):** `resolve`, `approve-ranking`, `select-trio` and `grace-expired` deliver in one step;
each takes `{ shortlist: { shortlistedCount, target } }` (ValidationError `shortlist.target` /
`shortlist.shortlistedCount:out-of-range`; GuardViolationError `shortlist-empty` → the system cancels with
`no-available-candidates`, applicable in in-review / expanded-review / escalated) and sets `deliveredAt`.

**Disclosures:** `small-pool` (Client proceeded), `below-threshold` (inconclusive panel delivered),
`tied-at-cutoff` (Shortlist larger than the target), `ranking-exhausted` (smaller: withdrawals emptied the
ranking) — the last two from `shortlistDisclosures`.

## 8. Application (8 states; terminal: screening-failed, shortlisted, not-shortlisted, withdrawn, voided)

| From | Event | To | Actors |
|---|---|---|---|
| screening | pass | qualified | professional |
| screening | fail | screening-failed | professional |
| screening | expire | screening-failed | system |
| qualified | release-to-panel | in-review | system |
| in-review | shortlist | shortlisted | system |
| in-review | pass-over | not-shortlisted | system |
| screening, qualified, in-review | withdraw | withdrawn | professional |
| (same three) | void | voided | system |

`shortlist` / `pass-over` record the delivered `rank` (integer ≥ 1) and `panelScore` (finite, > 0) and set
`deliveredAt`; only shortlisted Applications may be revealed.

An Application is created in `screening` by `startScreening` (applying = starting screening; one
Application per Professional per Job, ever). **Intake Queue entry:** `waiting → offered → claimed | lapsed`;
`waiting|offered → closed-out | left`.

## 9. Review Assignment (13 states; terminal: declined, invitation-expired, stepped-down, removed, rejected, accepted, released, released-paid)

| From | Event | To | Actors |
|---|---|---|---|
| invited | commit | committed | reviewer |
| invited | join-review | reviewing | reviewer |
| invited | stand-by | standing-by | reviewer |
| invited | decline | declined | reviewer |
| invited | expire-invitation | invitation-expired | system |
| committed | start-review | reviewing | system |
| standing-by | activate | reviewing | admin, system |
| reviewing | submit | submitted | reviewer |
| reviewing | miss-deadline | removed | system |
| submitted | accept | accepted | admin, system |
| submitted | reject | rejected | admin |
| committed, standing-by, reviewing | step-down | stepped-down | reviewer |
| invited, committed, standing-by | release | released | system |
| reviewing | release-paid | released-paid | system |

Only `accepted` and `released-paid` are paid — and never a volunteer review. **Volunteer Reviewers (D34):**
`ReviewerProfile.volunteerAgreement { program, termsVersion, agreedAt, recordedBy, revokedAt }`
(`validateVolunteerAgreement`; active from `agreedAt` until `revokedAt`, `isVolunteerAgreementActive`).
`inviteReviewer` takes the Reviewer's agreement and freezes `payoutWaived` on the Assignment from the
agreement active at invitation; later revocation never changes it. `payDueFor(assignment, job)` → the Job's
frozen `reviewerPayout` for a paid accepted/released-paid Assignment, else `null` (the service posts only a
non-null amount; the payments domain is unchanged). Volunteering never affects eligibility. Active evaluations (limit 2) = committed, standing-by,
reviewing. Reviewer Eligibility reasons, in order: `job-not-classified`, `reviewer-inactive`,
`is-job-client`, `not-qualified-for-role` / `tier-too-low`, `conflict-of-interest`, `applied-to-job`,
`active-evaluation-limit`, `previously-assigned-to-job`.

## 10. Scoring, agreement, ranking

- **Review:** one Response per rubric question, `{ questionVersionId, score: 1..5, justification }` (D27).
  A submission covers every pool Application exactly once. Any other value → `score-out-of-range`.
  Every Response needs a Justification (D28): blank after trimming → `justification-required`; shorter than
  the Job Policy's `minJustificationChars` → `justification-too-short`; longer than
  `JUSTIFICATION_MAX_CHARS` (2000) → `justification-too-long`. The justification is stored as submitted.
- **Source data (D29):** validation takes the pool as `{ applicationId, evidencePackageId }` entries; each
  Review records its Application's `evidencePackageId` (InvariantViolationError `evidence-package-missing`
  when a pool Application has none). Role version + question versions + Evidence Package + Responses form
  the review snapshot. Reviews and Evidence Packages are kept permanently (repositories: append-only).
- **aggregation-v2 (D30):** Candidate Score = **total** of the Review's question scores (8–40 for 8
  questions). Every Review has one; no Application is ever excluded. **Panel Score** = the deciding
  Reviewers' Candidate Scores combined by `panelAggregation`: `total` (default, 24–120), `mean` or `median`.
  Total and mean give the same ranking; OCCC is invariant to scaling every cell by one constant.
- **Agreement matrix:** `candidate` (default) — one row per pool Application, one column per reviewer,
  cells = Candidate Scores; `item` — one row per (pool Application × rubric question), cells = raw scores.
- **OCCC:** point estimate via `multipleReviewersOCCC` only (never `computeOCCC` for decisions). Matrix must
  be rectangular, ≥ 2 rows, exactly 3 columns, finite. Non-finite result → `null` + `no-variance`.
  The BCa confidence interval (seed 1001, 2000 resamples, 95%) is computed for the deciding trio only, as
  metadata.
- **Trio evaluation:** matrix rows < 2 or non-finite OCCC → `no-variance` (the only trio flag).
- **Concordant:** `occc !== null && occc >= occcThreshold` (exactly at threshold is concordant).
- **Winning Trio:** highest finite OCCC among the 10 trios; ties (|Δ| < 1e-12) → lexicographically smallest
  sorted reviewer-id tuple; no finite trio → lexicographically first trio (inconclusive).
- **Initial panel:** `concordant` or `expand`. **Expanded panel:** `concordant` or `inconclusive`.
- **Ranking (D31):** competition ranking (1, 2, 2, 4) on the ordering key — Panel Score descending, then
  (`tieHandling: 'break-by-spread'`) population standard deviation ascending; `keep-ties` uses the Panel
  Score only. Equal keys (|Δ| < 1e-9) **share a rank**; nobody is separated by id or chance (applicationId
  orders the display only). Each entry: `{ applicationId, rank, panelScore, spread, min, max, tied }`.
  Panel Decisions record `tieHandling`.
- **PanelDecision:** at most one per (Job, stage); an initial decision is `concordant` or `expanded` —
  see `panel-decision.ts` for the validation rules. The deciding trio is matched to the evaluated `trios` by
  its Reviewers (`isSameTrio`, any order), and the record keeps the matching evaluation; `methods` is the
  Job Policy's `ScoringMethods`.
  Reviewer agreement statistics are derived from PanelDecisions at read time.

## 11. Delivery

- `buildShortlist({ job, ranking, withdrawnApplicationIds })`: drops Applications withdrawn after Panel
  Start, recomputes competition ranks and `tied` among the rest (`rankingWithout`; the next-ranked move up),
  and returns `members`
  (every remaining Application with rank ≤ target = `min(openings + 2, ranking size)`, ties included),
  `passedOver`, the `summary` for the Job's delivery step and its `disclosures`. InvariantViolationError
  `withdrawn-not-in-ranking`.
- `buildCandidateReport` (D33) — per shortlisted Application: rank (+ tied), Panel Score with its method and
  maximum, each deciding Reviewer's Candidate Score under an anonymous label A/B/C (from the decision's sorted
  deciding reviewer ids — identical across the Job's reports), spread/min/max, per question every labelled
  score and Justification with total/mean/median/spread, panel facts (OCCC, threshold, concordant, expanded,
  CI), pipeline facts (Qualified Pool size, applicants screened, Knowledge Check score/question count), the
  Job's Disclosures, and `narrative: null` (deferred). Never Reviewer identities or non-deciding Reviewers'
  work; refuses non-shortlisted Applications and outside Reviews (InvariantViolationError).
- `recordHireOutcome`: delivered Jobs only, owner Client only, hired ⊆ shortlisted, satisfaction 1–5,
  compensation only with research consent, `unavailableWhenContacted` ⊆ shortlisted and distinct.

## 12. Tooling and quality gates

Node 22 LTS · npm workspaces · TypeScript 5.9.3 (strict + `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, `verbatimModuleSyntax`, …) ·
ESLint 10 + typescript-eslint 8.71 `strictTypeChecked` + import-x boundaries + purity rules ·
Prettier 3.9 · Vitest 4.1 (projects `occc`, `core`) · fast-check 4 · Stryker 10 (vitest runner) ·
lefthook · GitHub Actions `backend-core`.

Gates: typecheck (three configs) · lint with zero warnings · Prettier check · all tests ·
**100% line/branch/function/statement coverage** on every `domain/` folder · **mutation score ≥ 85%**
on domain code · OCCC port byte-identical (`npm run check:occc`, checksums in `packages/occc/integrity/occc-original.sha256`).
