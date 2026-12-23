# 22 — Domain: aggregation-v2 (Candidate Score total; Panel Score total | mean | median)

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A12; decision D30)

## What to build

Replace `aggregation-v1` (mean of means) with **aggregation-v2**:
- **Candidate Score** (one Reviewer, one Application) = the **total** of the Review's question scores. Fixed.
- **Panel Score** (one Application, the deciding trio) = `panelAggregation` of the three Candidate Scores:
  `total` (default) | `mean` | `median`. New Job Policy setting, validated and snapshotted at approval.

Rankings order by Panel Score. The agreement matrices are unchanged in shape (candidate cells = Candidate Scores,
item cells = raw scores). Every Panel Decision records the aggregation method version and `panelAggregation`, so
historical rankings are reproducible. Update `domain-core-spec.md` (§5, §10) and add a note to issue 10.

## Acceptance criteria

- [x] Candidate Score equals the sum of the Review's scores
- [x] Panel Score follows the policy: total, mean and median each verified on a worked example
- [x] `total` and `mean` produce the same ranking order; `median` can differ (example with one outlier Reviewer)
- [x] OCCC on the candidate matrix is unchanged between a mean-scaled and a total-scaled matrix (property test)
- [x] `panelAggregation` validated (unsupported value rejected) and snapshotted; Panel Decisions record it
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` and issue 10 updated

## Blocked by

- `19-scored-responses-no-insufficient-evidence.md`

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  `aggregation-v1` is replaced (no persisted decisions exist, ADR-0002). `finalScore` is renamed `panelScore` on
  ranking entries and on the Application (`rankApplication` validates a positive finite value, since totals reach
  120). New `panelScore(candidateScores, method)` helper. Gates: 724 core tests, 100% domain coverage,
  Stryker 95.37%.
