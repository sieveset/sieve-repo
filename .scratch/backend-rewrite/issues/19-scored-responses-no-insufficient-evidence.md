# 19 — Domain: every Response is scored (no Insufficient Evidence)

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A12; decision D27)

## What to build

Reviewers can no longer answer "Insufficient Evidence": every **Response** is a 1–5 score, so every Review yields a
**Candidate Score** and no Application is ever unassessable. Remove the whole exclusion chain that existed only for
Insufficient Evidence, end to end through the domain:

- the Response value `insufficient-evidence` and the "unassessable" Candidate Score result;
- the `minAssessedQuestions` setting (Platform Settings and Job Policy);
- exclusion of Applications from a trio's agreement matrix and ranking (and the excluded-ids lists on matrices,
  trio evaluations, rankings and Panel Decisions); item-matrix row dropping and its count;
- the trio flag `too-few-assessable` and the deciding-trio fallbacks that exist only for it (`no-variance` stays);
- the Job escalation reason `too-few-assessable`, the cancellation reason `too-few-assessable` and the disclosure
  `insufficient-evidence` (the `escalated` state keeps the single reason `inconclusive-panel`);
- the Application transition `in-review → excluded`, the terminal state `excluded` and its exclusion reason;
- the insufficient-evidence counts in the client summary (every question now has a mean).

Update `domain-core-spec.md` (§2, §5, §7, §8, §10, §11) to match, and add a `## Comments` note to issue 10 (no exclusions, no
too-few-assessable escalation).

## Acceptance criteria

- [x] A Review set containing a non-1–5 value (including the old `insufficient-evidence`) fails validation with
      `score-out-of-range`
- [x] Every accepted Review produces a Candidate Score; agreement matrices (candidate and item) always contain every
      pool Application (item: every Application × question)
- [x] Panel resolution has no too-few-assessable outcome; a trio with identical scores is still flagged `no-variance`
      and is never chosen as the Winning Trio when a finite trio exists
- [x] Job machine: `escalate` only with reason `inconclusive-panel`; the `too-few-assessable` cancellation reason and
      `insufficient-evidence` disclosure no longer exist
- [x] Application machine: no `excluded` state or `exclude` event; the generated exhaustive transition tests pass on
      the new table
- [x] Settings validation no longer knows `minAssessedQuestions`
- [x] Full suite green: typecheck (all configs), lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%
- [x] `domain-core-spec.md` and issue 10 updated

## Blocked by

None - can start immediately.

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run, as for issue 01). Beyond the listed removals: with a single escalation reason left,
  the `escalate` row from `in-review` is removed (only an expanded panel can be Inconclusive), the escalation record
  drops `reason`/`stage`, `escalateJob` takes no reason input, the select-trio / grace-expiry reason guards are gone,
  `decideEscalationExpiry` only ever answers `deliver-ranking`, and an initial Panel Decision allows only
  `concordant` / `expanded`. The Response field `value` is renamed `score`; the Candidate Score function returns a
  number. Gates: 717 core tests, 100% domain coverage, Stryker 95.28%.
