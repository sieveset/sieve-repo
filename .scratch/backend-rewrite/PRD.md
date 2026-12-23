# PRD — Sieve Backend Rewrite

Status: ready-for-agent

## Amendments — 2026-09-29 (domain-core grilling session)

The product authority is now the pilot spec and assessment framework in `docs/feature_docs/` (decision D1).
The following supersede the matching parts of this PRD; details in `.scratch/backend-rewrite/domain-core-decisions.md`
(D1–D24), `CONTEXT.md`, ADR-0004 and ADR-0005, and the domain-core spec `.scratch/backend-rewrite/domain-core-spec.md`.

- **A1 Fee** — the 10% Commitment Fee is replaced by a flat, per-**Panel Tier** **Evaluation Fee** from a versioned
  Pricing Schedule, frozen on the Job at approval; Reviewer pay is a fixed per-tier amount (D2).
- **A2 Classification gate** — Jobs pass Job Classification (Admin in the pilot, automated later) before payment:
  `draft → submitted → awaiting-payment → accepting-applications`; the Client picks a tier at or above the Minimum Tier (D3).
- **A3 Pipeline end** — Sieve's service ends at **Delivery** (Shortlist of openings+2 + Introductions). No offers,
  in-platform hires, `hiresRequired` or Client Shortlist extension; Hire Outcomes are Client-reported data (D4).
- **A4 Pool** — Application Window (7 days, one extension), Qualified Pool cap of 12 Seats with an Intake Queue and
  Seat Holds, pool settlement, Client decision for small pools, Panel Start as the refund boundary (D5, D6).
- **A5 Screening** — the AI Skill Test is replaced by bank-based **Screening** (Eligibility Checks + Knowledge Check,
  pass mark per role, default 5/10, one attempt) (D7).
- **A6 Reviewer Panel** — invite-only: 3 panelists + 1 standby invited at publication, 24h to commit, 72h from Panel
  Start; "kicked" is now **removed**; reviewers may **step down**; review scoring is the 8-question 1–5 rubric with
  Insufficient Evidence; Review Acceptance gates pay (D8–D10, D17).
- **A7 Resolution** — Inconclusive batch → **Inconclusive Panel**; Admin actions are approve / select another trio /
  cancel with refund ("force re-shortlist" and "re-run" are dropped); below-threshold Shortlists are disclosed (D11).
- **A8 Money** — Transaction = one provider operation (charge/refund/payout, `pending → succeeded | failed | cancelled`);
  money is a double-entry ledger; Wallet balances are derived (D13, ADR-0004).
- **A9 Agreement statistics** — participation events are replaced by immutable **Panel Decision** records; reviewer
  statistics and missed-deadline counts are derived at read time (D17, D22).
- **A10 Layout** — `shared/domain` + `shared/occc` become `packages/core` (feature-first, pure `domain/` folders) and
  `packages/occc` (ADR-0005); the Job/Application/ReviewAssignment/Transaction/IntakeQueueEntry machines are specified
  in the domain-core spec.

## Amendments — 2026-10-08 (free pilot)

- **A11 Free pilot (Fee Waiver)** — the pilot is free for Clients: the Pricing Schedule carries a **Fee Waiver**
  applied automatically to every Job approved under it, so the amount due is zero while the Evaluation Fee keeps
  its list price. Waived Jobs publish at approval (no payment step), never expire unpaid, and are never
  refunded. Reviewers are still paid the frozen per-tier payout. Client checkout, Wallets and refunds are still
  built in month one so ending the pilot is a settings change. Details: D26, issue 01 task 11.

## Amendments — 2026-10-31 (stakeholder feedback)

Stakeholder feedback on the issue 01 domain core, settled in a grilling session (decisions D27–D34 in
`.scratch/backend-rewrite/domain-core-decisions.md`; vocabulary in `CONTEXT.md`). D27 overrides the Reviewer
Assessment Framework v1 (§2.3, §6, §7) and D32 overrides the pilot spec's availability reconfirmation, under D1
precedence, until the founder amends those documents. Implemented by issues 19–22 on branch `issue-01-domain-core`.

- **A12 Scoring and review rules** (D27–D31) — **Insufficient Evidence is removed**: every **Response** is a 1–5
  score with a **Justification** of at least `minJustificationChars` (default 40); thin or missing evidence earns a
  low score with a justification saying so. No Application is ever unassessable, so the whole exclusion chain goes
  (`excluded` Application state, `too-few-assessable` escalation and cancellation, `insufficient-evidence`
  disclosure, `minAssessedQuestions`, item-matrix row dropping). **Source data is kept permanently**: a Review
  records the **Evidence Package** it scored; Reviews and Evidence Packages are append-only (no update/delete),
  including rejected submissions and Reviews on cancelled Jobs. **Aggregation-v2**: Candidate Score = total of the
  question scores; **Panel Score** = total (default) | mean | median of the deciding trio's Candidate Scores.
  **Ties**: competition ranking with `tieHandling` = `break-by-spread` (default; equal spread → shared rank) |
  `keep-ties`; every Application tied at the Shortlist cut-off is included (no cap), disclosed as `tied-at-cutoff`.
- **A13 Straight to Delivery** (D32) — **Availability Reconfirmation is removed**. The final ranking goes directly to
  **Delivery**: Job machine 12 states (no `confirming-availability`), Application machine 8 states (no `ranked`,
  `reconfirming`, `confirmed`, `unavailable`; delivery events `shortlist` / `pass-over`). Applications withdrawn after
  Panel Start vacate their place (`ranking-exhausted` if the ranking runs out). Mitigations: a Panel Start nudge to
  qualified Professionals to withdraw if unavailable, and a Hire Outcome field recording shortlisted candidates who
  were unavailable when contacted.
- **A14 Candidate Report** (D33) — the Client receives, per shortlisted Application: rank and Panel Score, **each
  deciding Reviewer's scores and Justifications under anonymous labels** (Reviewer A/B/C, consistent per Job —
  reverses D9's "individual scores never shown"), spread/min/max, per-question breakdown, panel agreement facts,
  pool and screening facts, rate vs budget, and Disclosures. The narrative (combined rationale, strengths, risks) is
  a reserved, always-empty slot for now.
- **A15 Volunteer Reviewers** (D34) — a Reviewer may review unpaid under a **Volunteer Agreement** (explicit consent
  via a dedicated agreement page; revocable only by an Admin). Volunteer status is frozen on each invitation, so
  Sieve's cost is fixed when it invites; a volunteer's accepted Review creates no Posting. Volunteers are selected,
  reviewed and tracked exactly like paid Reviewers. "Free" is never a $0 payout.

## Amendments — 2026-11-14 (infra grilling session, issue 02)

- **A16 Server-owned session** (ADR-0007) — the browser signs in with the Firebase client SDK only to obtain an ID
  token, which a `createSession` server action exchanges (fresh `auth_time` ≤ 5 min) for a 7-day httpOnly
  `__Host-session` cookie verified with `checkRevoked: true` on every request. Firestore and Storage rules deny every
  browser read and write; all reads are server-side (Server Components + React Query over GET route handlers; no
  `onSnapshot`); uploads use signed URLs. Remaining legacy pages keep a signed-in client SDK and narrow per-collection
  rules until the issue that owns each collection removes them (issue 28 removes the last). Legacy code that needed
  anonymous access is deleted, and Storage is closed from the start (issue 02 task 5). New code never uses client data SDKs.
- **A17 Hosting** (ADR-0008) — Vercel: Hobby during development, **Pro required before production launch** (first real
  Client or live payment; launch gate in issue 17). Portable by rule: no `@vercel/*` runtime dependencies, schedules only in
  Cloud Functions, plain env vars keyed on `SIEVE_ENV`, Node runtime only. No branch protection (GitHub Free, private
  repo): deploys are gated by CI instead (rules deploy `needs` CI; Vercel production deploys move behind CI in
  issue 04).

User stories and module notes below that contradict A1–A17 are marked **(superseded — A#)**.

## Problem Statement

Sieve's backend logic lives directly in Next.js pages and server actions, with no separation between presentation, business rules, and data access. Consequences observed in the code:

- **Identity is client-asserted**: server actions take `userId` as a parameter from the browser, so ownership checks compare against caller-supplied values.
- **Money state is client-driven**: payments are considered complete when the client navigates to a "success" page; there are no payment webhooks, no idempotency, and PayPal is hard-coded to Sandbox.
- **Domain rules are unenforced**: Job/Application/Review/Transaction statuses are raw strings scattered across 46+ files with inconsistent vocabulary (`open` vs `published`, `ended` vs `closed`); nothing prevents an illegal status write.
- **Background work is fire-and-forget**: long-running flows (AI vetting) are launched as un-awaited promises from serverless functions, where they die with the process.
- **Features are not independently swappable**: business logic, Firestore access, and UI concerns are interleaved, so no flow can be replaced or tested in isolation.

A solo developer (assisted by coding agents) has **one month** to deliver a production-ready backend with live payments, while keeping the existing Next.js app and frontend infrastructure essentially unchanged (subject to ADR-0002 — a page may change where a clean backend contract requires it).

## Solution

Rebuild the backend **inside the existing Next.js app** as a feature-sliced, layered architecture (ADR-0001):

- **Thin controllers**: Server Actions for interactive mutations (stable signatures by default — pages change only where a clean backend contract requires it, ADR-0002) and route handlers for webhooks/cron. No business logic in controllers.
- **Feature slices**: one slice per flow (`jobs`, `applications`, `reviews`, `payments`, `users`, `admin`), each containing its own controllers → services → domain ← repositories.
- **Shared core**: pure domain models and four state machines (Job, Application, ReviewAssignment, Transaction), the OCCC concordance math, Principal-based auth, Genkit, notifications, and a background-job outbox.
- **Security spine**: identity only from verified Firebase ID tokens (`Principal { uid, roles, isAdmin }`); `admin` custom claim gates the console; app roles as a `roles` array in the users doc; deny-by-default Firestore rules in git. **(amended — A16: server-owned session cookie; rules deny all browser access)**
- **Money via webhooks only**: server-computed amounts, `pending` Transaction at checkout, provider webhooks (signature-verified, idempotent) as the only path to `succeeded`, Job publication gated on `succeeded`.
- **Two-tier AI execution** (ADR-0003): synchronous Genkit calls inside server actions; crash-sensitive/scheduled work via an `aiJobs` Firestore outbox run by Firebase Cloud Functions.
- **Design principle (ADR-0002):** design quality outranks compatibility with the legacy codebase. The legacy logic, backend, and — where a clean contract requires it — the frontend are not constraints: the legacy code is faulty, which is exactly why this rebuild exists. Where legacy behavior conflicts with clean design or with this PRD and its issues, clean design and the new PRD/issues win. The goal is a well-designed, scalable, maintainable architecture that lasts the test of time.
- **Existing Firestore schema might be redesigned** (ADR-0002): the existing Firestore schema is reused only if fit for use. This can lead to data loss, but that is okay because the data in the current implementation is for testing purposes. Repositories are the only raw-document boundary.

The old code is **deprecated feature-by-feature** on a single Vercel deploy target: each slice's new controller keeps the old action signature (where it makes sense), and the old implementation is deleted the day the replacement ships.

## User Stories

1. As a Client, I want to post a Job through the wizard (scope, skills, categories, budget, commitment, description) so that I can start the hiring pipeline.
2. As a Client, I want to pay the 10% Commitment Fee via Stripe before my Job is published, so that Sieve has verified my intent. **(superseded — A1)**
2a. As a Client in the pilot, I want to post a Job without paying, so that I can try Sieve before committing money; I see the Evaluation Fee's list price marked as waived. **(A11)**
3. As a Client, I want my Job to publish only after the provider confirms payment (of the 10% Commitment Fee), so that a dropped connection or a faked "success" page cannot publish an unpaid Job. **(superseded — A1)**
4. As a Client, I want to edit my Job while it is still in an editable state, so that I can correct scope or budget before review starts.
5. As a Client, I want a Wallet I can fund via Stripe, so that I can settle fees without re-entering card details.
6. As a Client, I want to see my Jobs and their pipeline status on my dashboard, so that I know where each hire stands.
7. As a Client, I want to receive a notification when my Job's Shortlist is ready, so that I can act quickly.
8. As a Client, I want to see the full ranking of reviewed candidates with the Shortlist (top three) highlighted, and add any ranked candidate to the Shortlist, so that I can select who to Hire from a Shortlist I'm confident in. **(superseded — A3)**
9. As a Client, I want to withdraw a Job, so that I can stop the pipeline when my needs change.
10. As a Professional, I want to complete role onboarding where my CV is extracted, sanitized of PII, and turned into an anonymous bio, so that I am judged on skills, not identity.
11. As a Professional, I want to apply to a Job and be assessed with an AI-generated Skill Test matched to the Job's skills, so that my application is evidence-backed. **(superseded — A5)**
12. As a Professional, I want my Skill Test answers graded entirely server-side, so that answers and scoring cannot be tampered with. **(superseded — A5)**
13. As a Professional, I want my Application to enter the under-review pool only if I pass the Skill Test (score ≥ 5/10), so that review capacity goes to qualified candidates. **(superseded — A5)**
14. As a Professional, I want to be notified when I am shortlisted for a Job, so that I can prepare for the next step.
15. As a Professional, I want to see the Jobs I have applied to and their status, so that I know where I stand.
16. As a Reviewer, I want to be assigned a Review Assignment for a Job once it has enough applicants, with a clear deadline, so that I know what to review and when. **(superseded — A6)**
17. As a Reviewer, I want to see only sanitized, anonymous candidate profiles (bio + CV) when reviewing, so that my scoring is blind to identity.
18. As a Reviewer, I want to submit a scored Review for each candidate in my Assignment, and only for my own Assignment, so that the review record is trustworthy. **(amended — A12: every Response is a 1–5 score with a Justification)**
19. As a Reviewer, I want to be kicked and have my missed-deadline count incremented when I miss an Assignment deadline, so that reliability is measured. **(superseded — A6)**
20. As a Reviewer, I want to be paid for every Review Assignment I complete, regardless of concordance, so that my income is predictable and my agreement with peers is tracked as reliability statistics instead. **(amended — A15: not when reviewing under a Volunteer Agreement)**
21. As a Reviewer, I want to see my reliability statistics and earnings, so that I can track my standing.
22. As the system, when the required Reviews for a batch are submitted, I want to compute the OCCC, so that agreement is measured statistically rather than by opinion.
23. As the system, when OCCC exceeds the threshold, I want to shortlist the top three Applications and notify the Client and the shortlisted Professionals, so that the pipeline advances. **(superseded — A3)**
24. As the system, when a batch's OCCC is below the threshold, I want to expand the review once from three to five Reviewers and adopt the Winning Trio, so that the Shortlist is based on the best-agreeing panel.
25. As the system, when an expanded batch's Winning Trio is still below threshold, I want to mark the batch Inconclusive, notify the Admin, and auto-shortlist the Winning Trio after a configurable grace period (default 24 hours) unless the Admin acts, so that the pipeline never stalls indefinitely. **(superseded — A7)**
26. As the system, I want every status change on Job, Application, ReviewAssignment, and Transaction to go through its state machine, so that illegal states are impossible to write.
27. As the system, I want every privileged mutation to verify the caller's Firebase ID token and enforce ownership via the Principal, so that client-asserted identities are never trusted.
28. As the system, I want payment state to advance only from signature-verified, idempotent provider webhook events, so that replays, drops, and fakes cannot corrupt money records.
29. As the system, I want long-running or crash-sensitive work (AI flows, deadline sweeps) to run on the aiJobs outbox with Cloud Functions, so that no work dies with a serverless request.
30. As an Admin, I want a claim-gated admin console, so that only Admins can access cross-user data.
31. As an Admin, I want to browse and inspect users, Jobs, Applications, Reviews, and Transactions, so that I can operate the platform.
32. As an Admin, I want to manage categories and content (testimonials), so that the public pages stay current.
33. As an Admin, I want to broadcast emails to user segments, so that I can run marketing.
34. As an Admin, I want to see reviewer reliability statistics, so that I can manage the Reviewer pool.
35. As an Admin, I want to intervene on Inconclusive batches — approve the below-threshold Shortlist, force a re-shortlist, re-run the review (closes this Job and posts a new one), or close the Job — so that stalled pipelines are resolved by a human. **(superseded — A7)**
36. As an Admin, I want to inspect payment transactions and their provider references, so that I can reconcile money.
37. As a developer (or coding agent), I want every feature to be an independently swappable slice with its own tests, so that I can migrate one flow at a time and delete the old code when the new one ships.
38. As a developer, I want a seeded dev environment on a separate Firebase project with Stripe test mode, so that I can test end-to-end flows without touching production data or live money.
39. As a developer, I want an emulator golden-path test of the whole pipeline, so that each feature swap is verified against the full flow.
40. As a developer, I want the browser to be able to read only its own data (deny-by-default rules), so that the server layer is the single authorization boundary. **(superseded — A16)**
40a. As a developer, I want the browser to have no direct database or storage access — identity lives in a server-owned session cookie and every read and write goes through the server — so that the server layer is the only authorization boundary. **(A16)**
41. As the platform, I want the architecture to reserve a slot for the Shadow AI panel (deferred) and for extracting an `apps/api` to Cloud Run later, so that these additions are extensions, not rewrites.

**Added by A12–A15 (2026-10-31):**

42. As a Reviewer, I want every rubric question to offer only the five scored anchors, so that I always give my best judgement on the evidence in front of me instead of opting out.
43. As a Reviewer, I want to give a low score with a justification when an Evidence Package shows little or no evidence for a competency, so that thin evidence is reflected honestly in the score.
44. As a Reviewer, I want my submission refused with a per-question message when a justification is missing, too short or too long, so that I can fix exactly the Responses that fall short before resubmitting.
45. As a Reviewer, I want to know before I start that Clients read my justifications (under an anonymous label), so that I write them with the right care and never reveal my identity.
46. As the system, I want to require a Justification of at least the Job Policy's minimum length on every Response, so that "ok" or "." can never pass as a justification.
47. As the system, I want every Review to record the Evidence Package it scored, so that any Review can be reconstructed exactly against what the Reviewer saw.
48. As the system, I want every Review that passes completeness kept permanently — accepted or rejected, Job cancelled or not, Application withdrawn or not — so that source data is never lost for audit or methodology research.
49. As the system, I want Reviews and Evidence Packages stored append-only (no update or delete), so that no later code path can alter source data; corrections are separate audited records.
50. As the system, I want a Candidate Score to be the total of a Review's question scores, so that every Reviewer's number for an Application covers the same questions on the same scale.
51. As an Admin, I want to choose per platform settings version whether the Panel Score is the total, mean or median of the deciding Reviewers' Candidate Scores, so that Sieve can study aggregation choices without code changes.
52. As the system, I want every Panel Decision to record the aggregation and tie-handling methods used, so that every historical ranking can be reproduced.
53. As an Admin, I want to choose whether ties are broken by the smaller spread of reviewer scores or kept as ties, so that Sieve can decide between a fixed Shortlist size and never separating equal candidates.
54. As a Professional, I want an exact tie with another candidate never to be broken arbitrarily (by id or chance), so that I am never excluded from a Shortlist for a reason unrelated to my evaluation.
55. As a Client, I want every candidate tied at the Shortlist cut-off included and the larger Shortlist explained, so that I understand why I received more than openings + 2 candidates.
56. As a Client, I want the Shortlist delivered as soon as the ranking is final, without a reconfirmation wait, so that I receive candidates faster.
57. As a Professional, I want to be told at Panel Start that my application is with the panel and that I should withdraw if I am no longer available, so that I do not end up shortlisted for work I cannot take.
58. As the system, when an Application is withdrawn after Panel Start, I want the next-ranked Application to take its Shortlist place, and the shortfall disclosed if the ranking runs out, so that withdrawals never stall Delivery.
59. As a Client, I want to report which shortlisted candidates were unavailable when I contacted them, so that Sieve can measure the cost of not reconfirming availability.
60. As a Client, I want to see each shortlisted candidate's rank and Panel Score with its scale, so that I can read the result without knowing Sieve's internals.
61. As a Client, I want to see each deciding Reviewer's scores per question under consistent anonymous labels, so that I can see where reviewers agreed or differed and how each one scores across candidates.
62. As a Client, I want to read the Reviewers' justifications for each score, so that I understand the evidence behind the ranking.
63. As a Client, I want to see the panel's agreement (OCCC against the threshold, and whether the panel was expanded), so that I can judge how confident to be in the ranking.
64. As a Client, I want to see the candidate's spread of scores, Knowledge Check result and the Qualified Pool size, so that I have as much context as possible for each candidate.
65. As a Reviewer, I want my identity never revealed in a Candidate Report, and work by Reviewers outside the deciding trio never shown, so that blind, independent reviewing is preserved.
66. As a Reviewer, I want to volunteer to review unpaid during the pilot by agreeing once on a dedicated confirmation page, so that I can contribute without being asked on every invitation.
67. As a volunteer Reviewer, I want every invitation to state that it is a volunteer review and when I agreed, so that I always know the terms before I commit.
68. As a volunteer Reviewer, I want to decline an invitation without penalty while my request to stop volunteering is processed, so that I am never forced to work unpaid.
69. As an Admin, I want to record or revoke a Volunteer Agreement only against a recorded consent or request, so that volunteer status is always backed by evidence.
70. As the platform, I want volunteer status frozen on the invitation when Sieve sends it, so that Sieve never owes payment it did not plan for.
71. As the system, I want a volunteer's accepted Review (or a volunteer released-paid on cancellation) to create no ledger Posting, while still counting fully for the panel and reliability statistics, so that paying zero is clean and auditable.
72. As an Admin, I want each volunteer Review's list payout kept, so that the value volunteers donated can be reported.

## Implementation Decisions

**Architecture**
- ADR-0001: backend lives inside the Next.js app; no separate API service in month one. Server Actions are the interactive controllers; route handlers serve webhooks.
- ADR-0003: two-tier execution — Vercel for user-facing work, Firebase Cloud Functions (2nd gen, TS) for the `aiJobs` outbox (Firestore `onCreate` trigger) and scheduled sweeps (reviewer deadlines, maintenance). Shared feature code is imported from a shared package by both runtimes.

**Modules**
- `shared/domain` — pure domain models + four state machines (Job, Application, ReviewAssignment, Transaction) + fee rules. No I/O imports. **(superseded — A10)**
- `shared/occc` — OCCC concordance math, ported unchanged from the existing pure library. **(superseded — A10)**
- `shared/auth` — Principal resolution: session cookie/ID token → `verifyIdToken` → `Principal { uid, roles, isAdmin }`. Single entry point for all controllers.
- `shared/ai` — one Genkit instance + shared flow helpers. Individual flows (CV extraction, sanitization, bio generation, test generation, reviewer matching, review processing) live in their owning feature and are pure functions with no DB access.
- `shared/notifications` — OneSignal wrapper; services call it for transactional email/push. **(superseded — issue 02 task 7: email only, through the `Notifier` port; push postponed until a feature needs it)**
- `shared/outbox` — `aiJobs` queue primitive (create/claim/complete/fail, retry + dead-letter) and the Cloud Function runner.
- `features/payments` — `PaymentProvider` interface with Stripe and PayPal adapters; checkout-session creation (server-computed amounts); webhook route handlers; `TransactionService.applyProviderEvent` (the only path to `succeeded`, idempotent by stored provider event ID + terminal-state no-ops); wallets; Stripe Connect onboarding and reviewer payouts.
- `features/jobs` — wizard actions, draft/edit, fee-gated publication (Job states per issue 01: `draft` → `pending-fee` → `published`; withdraw from `pending-fee` returns to `draft`; Admin `closed` for non-payers), positions (`hiresRequired`, default 1 — a Job can produce multiple Hires), lifecycle transitions, queries. **(superseded — A2)**
- `features/applications` — application intake, skill-test sessions (AI-generated, server-graded, pass ≥ 5/10, single attempt), sanitization + bio wiring, anonymized profile. **(superseded — A5)**
- `features/reviews` — Review Assignment invitations (invite-only, decided in D8: Sieve invites, the Reviewer accepts or declines by a deadline, and Reviewers never browse or join Jobs; see issue 09), blind review submission (own Assignment only), OCCC evaluation → shortlist, one-time Expansion with Winning Trio adoption, Inconclusive-batch grace-period sweep (configurable, default 24h, below-threshold shortlist at expiry), deadline sweep hook, payout trigger (per completed Assignment, regardless of concordance). **(superseded — A6)**
- `features/users` — per-role onboarding, `roles` array management, profile reads.
- `features/admin` — claim-gated console services + React Query pages, built over other features' service APIs (never their repositories).
- Dev foundation — deny-by-default Firestore rules in git, dev/prod environment wiring, idempotent seed script, Vitest + emulator harness.
- **Agreement statistics** — one participation event per (Reviewer × batch), written only on submitted Assignments: `stage` (initial/expansion), `batchExpanded` (batch fact), `inDecidingPanel` (initial trio of unexpanded batches; Winning Trio of expanded ones — Winning Trio membership is recoverable as `batchExpanded && inDecidingPanel`; false for un-picked expansion reviewers), `batchOutcome` (concordant/shortlisted-below-threshold/admin-forced/job-closed) plus a `trigger` detail on shortlisted-below-threshold (admin-approved/grace-period-expired). No composite scores are stored — agreement rate (inDecidingPanel across concordant and shortlisted-below-threshold outcomes, since a below-threshold trio was still the best-agreeing panel), expansion-involvement rate, and inconclusive involvement are derived at read time; `admin-forced` and `job-closed` participations are excluded from the agreement rate. All Reviews (including expanded-batch ones) are retained as input to the deferred threshold-tuning/CI work. **(superseded — A9)**

**Amendments A12–A15 — domain modules (issues 19–22)**

Deep modules (much behaviour behind a small, stable interface, each tested through it):
- **Review validation** — validates a complete Review Assignment submission against the rubric, the pool's
  Applications (with their frozen Evidence Packages) and the Job Policy; returns the validated Review set or one
  ValidationError listing every issue. Responses are `{ questionVersionId, score: 1..5, justification }`; issue codes
  `justification-required`, `justification-too-short`, `justification-too-long` (2000 max), plus the existing
  completeness codes. Each Review carries `evidencePackageId`.
- **Panel scoring and ranking** — given accepted Reviews, a trio and the Job Policy, returns the ranking: per
  Application `{ rank, panelScore, spread, min, max, tied }` under competition ranking. Candidate Score = total;
  Panel Score per `panelAggregation`; ordering per `tieHandling`. No exclusions.
- **Panel resolution** — the initial/expanded/selected-trio decisions keep their shape; the `too-few-assessable`
  path and its deciding-trio fallbacks are removed; `no-variance` remains.
- **Shortlist selection** — from the deciding ranking, the Applications withdrawn after Panel Start and the
  openings: the Shortlist members (every remaining Application ranked within `min(openings + 2, pool)`, ties at the
  cut-off included) and the disclosures it implies (`tied-at-cutoff`, `ranking-exhausted`).
- **Candidate Report** — builds the Client-facing report for one shortlisted Application from the deciding Reviews,
  its ranking entry, the Panel Decision, the Job and pool facts; anonymous labels A/B/C assigned once per Job;
  `narrative: null`. Replaces the per-question client summary.
- **Reviewer pay rule** — `payDueFor(assignment, job)` returns the Job's frozen per-tier payout for a paid
  `accepted` / `released-paid` Assignment and null otherwise (including `payoutWaived`). The Reviewer profile carries
  an optional Volunteer Agreement `{ program, termsVersion, agreedAt, recordedBy, revokedAt }`; inviting a Reviewer
  freezes `payoutWaived` on the new Assignment. The payments domain is unchanged.

Table and field changes:
- **Job machine**: 12 states; `resolve`, `approve-ranking`, `select-trio`, `grace-expired` go to `delivered`
  (carrying the Shortlist and disclosures); escalation reason only `inconclusive-panel`; disclosures `small-pool`,
  `below-threshold`, `tied-at-cutoff`, `ranking-exhausted`; cancellation reason `too-few-assessable` removed.
- **Application machine**: 8 states; `in-review → shortlisted` (`shortlist`) / `→ not-shortlisted` (`pass-over`),
  both setting rank and Panel Score; `withdraw` / `void` from `screening | qualified | in-review`.
- **Settings / Job Policy** (settings version 2): add `minJustificationChars` (40, 1–500), `panelAggregation`
  (`total`), `tieHandling` (`break-by-spread`); `aggregationMethodVersion` becomes `aggregation-v2`; remove
  `minAssessedQuestions`, `availabilityResponseHours`, `reconfirmationAlertHours`. No data migration (ADR-0002).
- **Panel Decision**: no `excludedApplicationIds`; methods record `panelAggregation` and `tieHandling`.
- **Hire Outcome**: optional `unavailableWhenContacted` (⊆ shortlisted).
- **Later issues** (notes added to each): 02 seed v2 settings and a volunteer Reviewer; 07 Reviewer onboarding copy
  and the volunteer consent page; 08 append-only Evidence Packages, anonymize on account deletion; 09 append-only
  Reviews, justification UI, reworded rubric anchors, volunteer terms on invitations; 10 aggregation/ties, straight
  to Delivery, Panel Start nudge; 11 no reconfirmation sweeps; 12 ledger repository append-only, no Posting when
  `payDueFor` is null; 13 Candidate Report surface and Hire Outcome field; 15 Volunteer Agreement admin and Review
  export; 17 golden path without reconfirmation, with a tie and a volunteer.

**Key contracts and rules**
- **No DI library.** Constructor injection throughout. Each feature has a `di.ts` — its composition root — that is the *only* place concrete classes are instantiated. Controllers import services exclusively from their feature's `di.ts`; they never `new` a service or repository themselves.
- Cross-feature composition works di-to-di: `reviews/di.ts` may import `jobs/di.ts` to wire `JobService` into `ReviewService`'s constructor. A feature **never** obtains another feature's repository directly — if a service genuinely needs data from another feature's collection, the owning feature's service API grows a method (returning its domain model), and the consumer depends on that. The repository stays private to its owning feature; `di.ts` files are the only modules that ever name concrete classes.
- Tests bypass `di.ts` entirely — they construct services directly with in-memory fakes, which also guarantees fakes are actually in use.
- Repositories: Admin SDK only, named query methods, doc→domain mapping inside the repository, multi-document mutations via service-owned Firestore transactions/batches.
- Controller signatures stay stable during the rewrite by default (changes only where a clean design requires it — ADR-0002); identity arguments are removed (identity comes from the verified token).
- `admin` role is a Firebase custom claim; client/professional/reviewer roles live in the users doc `roles` array.
- Client-side reads: `onSnapshot` for live dashboard views (kept), React Query for the admin console and any new list-heavy surface. **(superseded — A16)**
- Reads (A16): Server Components for the first render; React Query over GET route handlers (polling / refetch-on-focus) for live views and list-heavy surfaces — never server actions, which Next dispatches one at a time per client. No `onSnapshot`; no client data SDK in new code.
- Kill-switch: a single config value that turns payments off. There is no old payment flow to fall back to (issue 02 task 5). No other runtime feature flags — the merge is the flag.

**Scope for month one**
- In: auth/roles, payments (fee + wallets + reviewer payouts), jobs, applications, reviews/OCCC/shortlist, full admin dashboard.
- Optional if time permits: messaging (`features/collaboration`).
- Out: Shadow AI panel, WebRTC calls, blog, careers (see Out of Scope).

## Build Order & Migration Strategy

Single deploy target; every step leaves the app deployable. Action signatures stay stable by default — a signature or page changes only where a clean backend contract requires it (ADR-0002) — and the old implementation body is deleted the day its replacement ships. No runtime feature flags (the merge *is* the flag); the only exception is the payments kill-switch. **Exception (issue 02 task 5):** legacy code that needed open Firestore rules was deleted before its replacement, so those flows are unavailable until their feature issues.

1. **Foundation** — `shared/` core (Principal, the four state machines, OCCC, notifications wrapper), deny-by-default rules in git, dev/prod env wiring, seed script, test harness. *(Issues 01, 02, 03 — no user-visible change yet.)*
2. **Payments first** — transactions, webhook handlers, commitment fee, then wallets and reviewer payouts. Highest-risk production surface first: ~3 weeks of slack to shake out webhook edge cases in Stripe test mode before launch. *(Issues 04, 05, 12.)*
3. **Jobs** — posting wizard → `pending-fee` → published on `succeeded`. Job state machine live end-to-end. *(Issue 06.)*
4. **Applications** — sanitization/bio, skill test, application into the review pool. *(Issues 07, 08.)*
5. **Reviews** — assignments, blind scoring, OCCC, shortlist, deadline sweeps, reviewer payouts. *(Issues 09, 10, 11.)*
6. **Admin dashboard** — claim-gated console (React Query) over the other features' service APIs. Built last, because every collection already has its canonical repository. *(Issues 14, 15, 16.)*
7. **Deletion pass, feature-by-feature** — old action bodies and orphaned lib code are deleted as each swap lands, not in one day-29 cleanup. *(Baked into every issue's acceptance criteria.)*

Critical path: 01/02 → 04 → 06 → 08 → 09 → 10 → 13 → 17 (golden path becomes the standing merge gate). Slack work: 05 (PayPal — first cut), 18 (messaging — optional stretch).

## Testing Decisions

Good tests assert external behavior only: given a Principal and inputs, the observable outcome (state transitions, notifications emitted, provider events recorded) — never internal call sequences or Firestore queries.

- **`shared/domain` + `shared/occc`**: exhaustive pure unit tests — every legal transition, every illegal transition throws; OCCC ported test expectations from the existing library. No mocks.
- **Services** (`payments`, `jobs`, `applications`, `reviews`, `users`): unit tests with in-memory fake repositories. Priority cases: webhook idempotency (replay, out-of-order, terminal-state no-op), fee gating, skill-test grading, review authorization (own Assignment only), OCCC → shortlist/expand.
- **Admin**: light tests — authorization checks only (non-admin Principal rejected on every service).
- **`shared/auth`, `shared/notifications`, `shared/outbox`**: thin contract tests.
- **Golden path**: one end-to-end script against the Firebase Emulator — post Job → pay (simulated webhook) → 10 Applications with tests → 3 Reviews → OCCC → Shortlist → Hire — plus a manual dev-environment smoke test (Stripe test mode, real dev Firebase, real LLM calls) at the end of each feature swap.
- **Amendments A12–A15**: behaviour tests through each deep module's public interface (Review validation,
  panel scoring and ranking, Shortlist selection, Candidate Report, Reviewer pay rule) — e.g. a tie at the cut-off
  yields a larger Shortlist and the `tied-at-cutoff` disclosure; total and mean give the same ranking; a volunteer's
  accepted Assignment has no pay due. Machine changes reuse the generated exhaustive transition-table tests.
  Existing tests asserting removed behaviour are rewritten, not deleted silently. Prior art: the domain's
  `*.test.ts` files and `test-support/` builders. The gates stay: 100% domain coverage, Stryker ≥ 85%.
- **Merge gate**: no feature swap merges without its domain + service tests green and the golden-path suite green.
- Prior art: existing Vitest setup and the pure OCCC package (`ssm/ssm`) and its test expectations.

## Out of Scope

- **Threshold tuning and confidence intervals** over accumulated review data (using all Reviews, including expanded-batch ones) — deferred. Participation events and every submitted Review are retained as its input.
- **Amendments A12–A15 deferred**: the Candidate Report narrative (combined rationale, strengths, risks — slot
  reserved, empty); an optional non-scoring "evidence limited" flag on Responses; a research export of Reviews
  (admin, issue 15); saving drafts of stepped-down/removed Reviewers; rewording the rubric's score-1 anchors and
  reviewer instruction (founder content work, needed before the first real review); legal review of unpaid volunteer
  terms.
- **Shadow AI panel** (multi-LLM vetting benchmark) — deferred. The concrete re-add slot: a `vetting` flow type registered in the `aiJobs` outbox (tier-2 by nature — it's long-running), an `aiVettingResults` collection, and an admin comparison surface in the console (human vs AI shortlists). None of these are built now; none of the built code needs changing to accept them. The old code and its guide are in git at `06f2903` (`src/ai/flows/vetting-flow.ts`, `src/ai/flows/ai-occc-flow.ts`, `docs/SHADOW_AI_SYSTEM_GUIDE.md`).
- **WebRTC video calls** — cut for month one; the hire flow ends at "contact agreed" with notifications to both parties.
- **Messaging** — optional stretch only; not on the critical path.
- **Blog and careers pages** — cut; the admin content module keeps testimonials and categories.
- **Separate API service / Cloud Run / second cloud** — extraction target only (ADR-0001).
- **PayPal** — behind the same `PaymentProvider` but the first cut if the month slips (Stripe ships alone if needed).
- **Client→Professional payment rail** — Sieve never moves money between Clients and Professionals. The business ends at Shortlist delivery; Clients contact and pay Professionals directly, outside the platform. No Professional earnings, balances, or payout paths exist or may be reintroduced from the old codebase.
- **Frontend redesign** — not a priority (ADR-0002); pages keep their current style except where a clean backend contract requires a change. React Query is adopted only where new implementation needs it.
- **Runtime feature flags** (except the single payments kill-switch) and Playwright UI coverage expansion.

## Further Notes

- Environments: `sieve-dev` / `sieve-prod` Firebase projects; one Vercel project with branch-bound env vars (`dev` branch → dev Firebase + Stripe test mode + PayPal sandbox; `main` → prod). PR previews default to the dev environment. Long-lived `dev` branch; feature PRs target `dev`, releases are `dev` → `main`. No branch protection (GitHub Free, private repo, A17): deploy safety comes from CI — the rules-deploy job `needs` the `backend-core` job (issue 02); from issue 04, Vercel's automatic production deploy of `main` is disabled and CI triggers it via a deploy hook after checks pass (ADR-0008).
- The `ssm/ssm` standalone OCCC package and its test suite are the canonical porting source for `shared/occc` (moved into place, not copied). The legacy copies `src/lib/occc_js/` and deprecated `src/lib/occc.ts` are deleted with their consumers (the AI flows) in issue 02 task 5.
- The current code's gaps this PRD specifically closes: client-asserted `userId`, success-page payment completion, hardcoded Sandbox PayPal, stringly-typed statuses, fire-and-forget background AI.
- Source documents: `CONTEXT.md` (glossary), `docs/adr/0001`–`0003` (incl. 0002 schema freedom), `backend-architecture-decision.html`.
