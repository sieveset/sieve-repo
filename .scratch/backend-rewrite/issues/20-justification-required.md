# 20 — Domain: a Justification on every Response

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A12; decision D28)

## What to build

A Review Assignment submission is complete only when **every Response carries a Justification** — the Reviewer's
written reason for that score. The submit-time completeness check refuses the whole submission (nothing persisted;
the Reviewer fixes and resubmits) and reports every offending Response by Application and question:

- `justification-required` — blank after trimming;
- `justification-too-short` — shorter than the Job Policy's `minJustificationChars` (new setting, default 40,
  valid 1–500, snapshotted into the Job Policy);
- `justification-too-long` — longer than 2000 characters.

The Response field is named `justification` (the term "rationale" is reserved for the Candidate Report's narrative).
Quality acceptance (auto in the pilot, manual optional) is unchanged. Update `domain-core-spec.md` (§5 settings, §10 Review) and
add a `## Comments` note to issue 09 (justification required in the review UI; per-question error display).

## Acceptance criteria

- [x] A submission where every Response has a justification of at least the policy minimum validates
- [x] Blank, too-short and too-long justifications each fail with their code at path
      `reviews.<applicationId>.<questionVersionId>`, all reported together with the existing completeness issues
- [x] Length is measured after trimming; the minimum comes from the Job Policy, not the live settings
- [x] `minJustificationChars` is validated (1–500) and snapshotted at Job approval
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` and issue 09 updated

## Blocked by

- `19-scored-responses-no-insufficient-evidence.md`

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  `validateReviewSet` takes `minJustificationChars` from the caller (the service passes the Job Policy's value);
  `DEFAULT_PLATFORM_SETTINGS.version` is now 2. Gates: 720 core tests, 100% domain coverage, Stryker 95.31%.
