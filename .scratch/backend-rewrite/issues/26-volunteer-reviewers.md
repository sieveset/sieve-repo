# 26 — Domain: Volunteer Reviewers (Volunteer Agreement, frozen on the invitation)

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A15; decision D34)

## What to build

A Reviewer may review unpaid under a **Volunteer Agreement**: the Reviewer profile carries an optional agreement
`{ program, termsVersion, agreedAt, recordedBy: 'reviewer' | 'admin', revokedAt }`. Inviting a Reviewer freezes
`payoutWaived` on the new Review Assignment from the agreement active at that moment — Sieve's offer is the terms, so
later revocation affects only later invitations; an activated standby keeps its invitation's terms.

A pure pay rule decides what an Assignment is owed: the Job's frozen per-tier payout for a paid `accepted` or
`released-paid` Assignment, and nothing for a waived one or any unpaid state. The service builds a ledger Posting
only when an amount is due; the payments domain is unchanged. Acceptance, reliability statistics, Reviewer
Eligibility and panel behaviour are identical for volunteers. The Pricing Schedule still requires positive payouts.

Update `domain-core-spec.md` (§6, §9) and add notes to issues 07 (consent page with an explicit "I agree" button, never a bare
link), 09 (invitation and commit page state the volunteer terms), 12 (no Posting when no pay is due), 15 (Admin
records or revokes agreements against a recorded consent or request), 02 (seed a volunteer Reviewer), 17 (golden path
with one volunteer).

## Acceptance criteria

- [x] An invitation to a Reviewer with an active agreement has `payoutWaived: true`; with none, or a revoked one,
      `false`
- [x] Revoking after the invitation does not change that Assignment's `payoutWaived`
- [x] Pay rule: paid accepted → the Job's frozen payout; paid released-paid → the payout; waived accepted or
      released-paid → nothing; every other state → nothing
- [x] Reviewer Eligibility results are identical with and without an agreement
- [x] Agreement validation (program and terms version non-blank; revocation not before agreement)
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` and issues 02, 07, 09, 12, 15, 17 updated

## Blocked by

None - can start immediately.

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  `inviteReviewer` takes `volunteerAgreement` (the Reviewer profile's); `payDueFor` lives with the other
  Assignment rules in the reviews domain. Gates: 672 core tests, 100% domain coverage, Stryker 95.46%.
