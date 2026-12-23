# 01 — Domain core: models, state machines, money ledger, OCCC

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The pure domain core of the rewrite, specified in **`.scratch/backend-rewrite/domain-core-spec.md`**. It was
first built through an implementation kit (tasks 01–11, retired after issues 19–26 — see D36; the kit is
preserved at git tag `issue-01-kit`):

- **Workspace and tooling** (task 01): npm workspaces with `packages/core` (feature-first, ADR-0005) beside
  the root Next.js app; strict TypeScript (plus a domain-only config with no Node types), ESLint 10 with
  feature-boundary and domain-purity rules, Prettier, Vitest 4, fast-check, Stryker, lefthook, and the
  `backend-core` GitHub Actions workflow.
- **OCCC port** (task 02): `ssm/ssm` moved byte-for-byte into `packages/occc` (`@sieve/occc`) with a
  hand-written, compile-time-checked public API.
- **Shared primitives** (task 03): typed errors, branded ids, `Instant`, `Money`, injected `Rng`, the
  state-machine kit, `PlatformSettings` → per-Job `JobPolicy` snapshot.
- **Payments** (task 04): Transaction machine with idempotent provider events; double-entry ledger
  postings and derived balances (ADR-0004).
- **Jobs** (task 05): tier pricing (flat Evaluation Fee), the 12-state Job machine and commands
  (classification gate, payment window, application window and pool settlement, seats, cancellation and
  refunds, escalation, delivery).
- **Applications** (task 06): Screening (eligibility + knowledge check), the 8-state Application machine,
  withdrawals, the Intake Queue with Seat Holds.
- **Reviews** (tasks 07–08): Reviewer Eligibility, the 13-state Review Assignment machine, rubric and Review
  validation, aggregation-v2, candidate/item agreement matrices, OCCC wrapper, ranking, initial/expanded
  panel resolution with the Winning Trio, Panel Decision records, reviewer agreement statistics.
- **Delivery** (task 09): Shortlist, Candidate Report, Hire Outcome (availability reconfirmation removed by D32).
- **Quality gates** (task 10).
- **Fee Waiver** (task 11): a Pricing Schedule may waive the Evaluation Fee for every Job approved under it
  (the free pilot); waived Jobs publish at approval, never expire unpaid and are never refunded; Reviewers
  are still paid. Added after the requirement change recorded as D26.

Decisions: `.scratch/backend-rewrite/domain-core-decisions.md` (D1–D37), `CONTEXT.md`, ADR-0004, ADR-0005.
This issue **supersedes** the earlier version of issue 01 (10% Commitment Fee, offer/hire states, top-three
Shortlist, Shortlist extension, participation events).

## Acceptance criteria

- [x] Kit tasks 01–11 each passed `verify:task` in order, one commit each (historical; kit retired, D36)
- [x] Issues 19–26 (stakeholder feedback, D27–D35) implemented on this branch
- [x] Gates green: `npm run typecheck:core`, `lint:core`, `format:check:core`, `check:occc`,
      `test:coverage` (100% domain), `test:mutation` (≥ 85%)
- [x] Every machine's transition table matches the spec exactly; every legal transition passes and every
      illegal (state, event) pair and wrong actor throws (generated exhaustive tests)
- [x] OCCC port byte-identical to `ssm/ssm` (checksums), its 64 tests pass unchanged; decisions use the
      point estimate only; the bootstrap CI is metadata for the deciding trio only
- [x] Review resolution encoded: one Expansion only, Winning Trio = argmax over C(5,3) with deterministic
      tie-break, below-threshold escalation (too-few-assessable removed by D27), disclosures
- [x] Fees and payouts come only from the frozen per-tier pricing; ledger postings always balance
- [x] Domain purity enforced by lint AND by the domain-only tsconfig
- [x] 100% line/branch/function/statement coverage on every `domain/` folder; Stryker mutation score ≥ 85%
- [ ] `backend-core` CI workflow green on the pull request

## Blocked by

None — can start immediately.

## Comments

- 2026-09-29 — Rewritten after the domain-core grilling session. The kit was validated end-to-end against a
  private reference implementation in a clone of this repository: every task goes red on start and green
  when correctly implemented; the acceptance tests reach 100% coverage and a 95.4% mutation score.
- 2026-09-29 — Implemented on branch `issue-01-domain-core` from the validated reference implementation, one commit per kit task. `npm run verify:task -- 10` passes: 780 tests, 100% domain coverage, Stryker 95.44%, OCCC port byte-identical, legacy app typecheck unchanged (0 errors). Remaining: push the branch, open the PR and confirm the `backend-core` CI workflow is green (status `ready-for-human` until then).
- 2026-10-08 — Task 11 (Fee Waiver, D26) implemented on `issue-01-domain-core` after the free-pilot requirement change. `npm run verify:task -- 11` passes: 794 tests (730 core + 64 OCCC), 100% domain coverage, Stryker 95.36%.
- 2026-10-31 — Stakeholder feedback (PRD A12–A15, decisions D27–D34) amends this issue's code on the same branch:
  issues 19–26 (no Insufficient Evidence, Justification on every Response, Reviews record their Evidence Package,
  aggregation-v2, tie handling, straight to Delivery, Candidate Report, Volunteer Reviewers); issue 27 is the
  founder's content and document work. The kit tasks 01–11 stay as the historical record; the new work is gated by
  the same full suite (100% domain coverage, Stryker ≥ 85%), not by new kit tasks. This issue is complete again when
  19–26 are done and the `backend-core` CI workflow is green.
- 2026-11-30 — Two-axis code review (standards + spec) against D1–D36. Fixes recorded as D37: wrong actors raise
  `ActorNotAllowedError` everywhere (`assertCommandActor`, `NoInfer` event parameters), the Shortlist recomputes
  `tied`, Panel Decisions match the deciding trio by Reviewers, the D20 property tests, and doc drift corrected
  here and in the spec.
