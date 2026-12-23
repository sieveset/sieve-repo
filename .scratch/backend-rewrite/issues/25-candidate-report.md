# 25 — Domain: Candidate Report for each shortlisted Application

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A14; decision D33)

## What to build

At Delivery the Client receives a **Candidate Report** per shortlisted Application, built purely from the deciding
Reviews, the ranking entry, the Panel Decision, the Job and pool facts. It replaces the per-question client summary.

Contents:
1. rank (with tied flag) and Panel Score with its scale (aggregation method and maximum possible);
2. each deciding Reviewer's Candidate Score under an anonymous label A / B / C — labels assigned once per Job from the
   deciding Reviewers and identical across every report of that Job;
3. spread, min and max of those Candidate Scores;
4. per question, in rubric order: competency, each labelled Reviewer's score, panel total / mean / median, spread;
5. every Justification verbatim, by question and label;
6. panel facts: OCCC, threshold, concordant or below threshold, whether the panel was expanded, the confidence
   interval when present;
7. pipeline facts: Qualified Pool size, applicants screened, the candidate's Knowledge Check score out of the question
   count;
8. the Job's Disclosures;
9. `narrative`: always null for now (reserved for combined rationale, strengths, risks).

Never in a report: Reviewer identities, Reviews from Reviewers outside the deciding trio, other Applications.
Rate vs budget is added by the service (already unblinded at Delivery). Update `domain-core-spec.md` §11 and add notes to issues
13 (Candidate Report surface) and 07/09 (Reviewers are told Clients read their justifications).

## Acceptance criteria

- [x] A report for a concordant initial panel contains every item above with correct values (worked example)
- [x] Labels A/B/C are consistent across all reports of one Job
- [x] Building a report with a Review from a non-deciding Reviewer, or for a non-shortlisted Application, fails
      with an InvariantViolationError
- [x] An expanded panel's report shows only the Winning Trio's scores and states that the panel was expanded
- [x] `narrative` is null
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` and issues 07, 09, 13 updated

## Blocked by

- `20-justification-required.md`
- `22-aggregation-v2.md`
- `23-tie-handling.md`
- `24-straight-to-delivery.md`

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  `summarizeForClient` is removed. The report's Panel Score value is the Shortlist entry's (the ranking is the
  source of truth); rate vs budget is added by the service. Gates: 663 core tests, 100% domain coverage,
  Stryker 95.44%.
