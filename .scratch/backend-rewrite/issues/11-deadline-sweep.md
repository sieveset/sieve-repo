# 11 — Reviews: deadline sweep & kicks

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The scheduled reliability sweep on the Cloud Functions scheduled trigger (issue 03).

- Runs on a schedule: finds Review Assignments past their **review** deadline still `pending`, and past their **decision** deadline still `pending-decision`.
- Review-deadline breaches: kick the Assignment (`→ kicked` with kicked-at timestamp), increment the reviewer's `missedDeadlines` counter (service-owned transaction: assignment + user doc).
- Decision-gate breaches: `→ expired` — **no** `missedDeadlines` increment (the Reviewer never accepted); backfill handled per issue 09.
- Notify the kicked reviewer; if a Job can no longer progress, notify admin (job-stuck).
- **Inconclusive grace-period expiry**: also finds Inconclusive batches past their grace period with no Admin action and resolves them by shortlisting the Winning Trio (below-threshold, trigger: grace-period-expired — the detection lives here, the resolution logic in issue 10's service). Batches still inside the grace period are untouched.
- Re-runnable safely: an already-kicked Assignment or an already-resolved batch is a no-op on the next sweep.
- Old cron route handler logic for this sweep replaced (the Vercel cron stub for this purpose is retired).

## Acceptance criteria

- [ ] In dev, backdating an Assignment's review deadline and running the sweep kicks it and increments the reviewer's count atomically; backdating a `pending-decision` deadline expires it without a missed-deadline count
- [ ] An Inconclusive batch past its grace period auto-shortlists the Winning Trio on the sweep; one still inside the period is untouched
- [ ] Second sweep run is a no-op
- [ ] Reviewer-kicked and job-stuck notifications fire with correct recipients
- [ ] Sweep works against prod-shaped data volume in dev without timeout

## Blocked by

- `03-aijobs-outbox.md`
- `09-review-assignment.md`
- `10-occc-shortlist.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Scope grows (D5, D6, D12, D15, D17): the sweep also handles screening-session expiry, Seat Hold lapses and queue offers, intake close / pool settlement, client-decision timeouts, payment-window expiry, invitation expiry (no penalty), review deadlines (`removed`, no stored counter — reliability is derived), availability response lapses, escalation grace expiry, and reconfirmation alerts. Each check has a pure domain rule in issue 01 (`decidePoolSettlement`, `decideEscalationExpiry`, `isPaymentWindowExpired`, `isReconfirmationAlertDue`, …). See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): `isPaymentWindowExpired` is always false for waived Jobs, so `expire-unpaid` never fires for them.
- 2026-10-31 — Straight to Delivery (D32, PRD A13, issue 24): there are no reconfirmation sweeps — no availability response windows to lapse and no reconfirmation alerts (`availabilityResponseHours`, `reconfirmationAlertHours`, `isReconfirmationAlertDue` removed). The Inconclusive Panel grace-expiry sweep delivers directly (`expireEscalationGrace` takes the Shortlist summary).
- 2026-11-14 — Infra grilling session (issue 02, ADR-0008): schedules live only in Cloud Functions. When this sweep replaces the legacy tasks (`checkReviewerDeadlines`, `checkExpansionProgress`, `checkShortlistTimeout` in `src/lib/cron-tasks.ts`), delete `src/app/api/cron/`, `src/lib/cron-tasks.ts` and the `crons` entry in `vercel.json`. Acceptance: `vercel.json` has no `crons` key.
- 2026-12-07 — Issue 02 task 5 grilling: `api/cron`, `lib/cron-tasks.ts` and `vercel.json` are already deleted, so the 2026-11-14 deletion step is done. No sweep runs until this issue. The legacy code can be read at commit `06f2903`.
