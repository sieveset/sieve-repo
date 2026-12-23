# 21 — Domain: Reviews record the Evidence Package they scored

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A12; decision D29)

## What to build

Source data must let any Review be reconstructed exactly. Each **Review** records the **Evidence Package** it scored:
the validated Review set copies each pool Application's frozen Evidence Package id onto its Review, and refuses to
build a Review for an Application with no frozen package (invariant). Together with the role version and question
versions already recorded, this is the framework's review snapshot.

The retention rules are service/repository rules, recorded as notes on the issues that build them:
- issue 09: every Review that passes completeness is stored permanently (accepted or rejected, Job cancelled,
  Application withdrawn); the Review repository has no update or delete methods;
- issue 08: Evidence Packages are immutable and permanent, append-only repository; account deletion anonymizes,
  never deletes;
- issue 12: the ledger repository has no update or delete methods (D13, previously not written into the issue).

Update `domain-core-spec.md` §10.

## Acceptance criteria

- [x] Every Review in a validated set carries the Evidence Package id of its Application
- [x] Validating a set that includes an Application without a frozen Evidence Package fails with an
      InvariantViolationError
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` updated; notes added to issues 08, 09 and 12

## Blocked by

- `19-scored-responses-no-insufficient-evidence.md`

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  `validateReviewSet` takes `pool: { applicationId, evidencePackageId }[]` instead of `poolApplicationIds`.
  Gates: 721 core tests, 100% domain coverage, Stryker 95.27%.
