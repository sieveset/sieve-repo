# 23 — Domain: tie handling (break-by-spread | keep-ties) with competition ranking

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A12; decision D31)

## What to build

Rankings use **competition ranking** (1, 2, 2, 4): Applications equal on the ordering key share a rank, and nobody is
ever separated by id or chance. New Job Policy setting `tieHandling`:
- `break-by-spread` (default): key = Panel Score descending, then spread (population standard deviation of the
  trio's Candidate Scores) ascending; equal on both → shared rank;
- `keep-ties`: key = Panel Score only; spread is reported but never orders.

Each ranked entry reports rank, Panel Score, spread, min, max and whether it is tied. Equality is exact for integer
Panel Scores (total, median) and within a small epsilon for mean and spread. The applicationId tie-break is removed
(display order among equal ranks may use it; membership never does). Panel Decisions record `tieHandling`. The
Winning Trio tie-break is unrelated and unchanged. Update `domain-core-spec.md` (§5, §10).

## Acceptance criteria

- [x] break-by-spread: equal Panel Scores ordered by smaller spread; equal score and spread share a rank
- [x] keep-ties: equal Panel Scores share a rank regardless of spread
- [x] Ranks follow competition ranking (the next rank after a k-way tie skips k − 1)
- [x] Each entry reports spread, min, max and a tied flag
- [x] `tieHandling` validated and snapshotted; Panel Decisions record it
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` updated

## Blocked by

- `22-aggregation-v2.md`

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  One epsilon rule (|Δ| < 1e-9) serves every Panel Score method — integer totals and medians differ by at least
  0.5, so it is exact for them. Gates: 727 core tests, 100% domain coverage, Stryker 95.41% (the surviving
  ranking mutants are equivalent: the display-order id comparison and epsilon boundaries).
