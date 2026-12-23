# 13 — Hire flow: shortlist → hire

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The end of the pipeline: the Client acts on the Shortlist (PRD story 8 — the ranking itself is the deliverable).

- **Ranking surface**: the Client sees the full ranking of reviewed candidates for the Job, with the Shortlist (top three, seeded by issue 10) highlighted. Candidates remain anonymized until hire.
- **Shortlist extension (add-only)**: the Client may promote any ranked (non-shortlisted) Application onto the Shortlist — an explicit service-level action through the Job/Shortlist state machine. Removal of seeded candidates is not supported. A Hire must pick from the Shortlist; hiring a non-shortlisted Application is rejected.
- **Hire** (per candidate, machine per issue 01): selection from the Shortlist moves the *Application* → `offer-pending`; several Applications may be `offer-pending` concurrently while the Job stays `shortlisted`. Recording the hire moves the Application → `hired`, reveals the Professional's identity to the Client, and fills one of the Job's positions; the Job → `hired` when all `hiresRequired` positions are filled. Offer lifecycle on the Application: `offer-pending` → `hired` (Client) | `offer-declined` (either party) | back to `shortlisted` (Client pulls the offer to re-offer the position).
- Client withdraw: Job → `withdrawn` via the state machine (`closed` is the Admin path).
- **Minimal post-shortlist service** (scope decision): whether an in-app offer requires the Professional's *acceptance* is deferred; the machine's edges are actor-defined (issue 01) so either future composes without machine changes.
- **The pipeline ends here**: Sieve never pays the Professional (PRD Out of Scope). The flow ends at "contact agreed" with notifications to both parties; the Client contacts and pays the Professional directly, outside the platform.
- Old shortlist/hire action code replaced; signatures stable by default (ADR-0002).

## Acceptance criteria

- [ ] In dev: a Client sees the full ranking with the Shortlist highlighted, adds a ranked non-shortlisted candidate to the Shortlist, and hires from the extended Shortlist → Application `hired`, Job `hired` (1 of 1 positions), Professional notified, other shortlisted candidates notified as not hired
- [ ] Hiring an Application that is not on the Shortlist is rejected (service-level test); Shortlist extension is add-only
- [ ] Multi-hire: a Job with `hiresRequired` = 2 accepts two concurrent offers and reaches `hired` only after the second; a Job with 1 position stays `shortlisted` while an offer is out
- [ ] Withdraw path works from the correct states only; `withdrawn` is terminal
- [ ] A Client cannot act on another Client's Job (Principal ownership test)
- [ ] Hiring beyond `hiresRequired`, double-hiring the same Application, and hire-after-close are impossible (state machine tests)
- [ ] Old shortlist/hire action code deleted

## Blocked by

- `10-occc-shortlist.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded (D4, D12): no in-platform hire. This issue becomes **Delivery**: availability reconfirmation (parallel asks, one-at-a-time replacement, never over-ask), Shortlist of openings+2, simultaneous Introductions, unblinding of shortlisted Professionals only, Disclosures, and the 30-day Hire Outcome follow-up. The Client sees the Shortlist only (no full ranking, no extension). See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): small-pool Client decision on a waived Job is "proceed or cancel" (no refund wording); cancellations of waived Jobs record `refundDue: false` and never create a refund Transaction.
- 2026-10-31 — Straight to Delivery (D32, PRD A13, issue 24): the Shortlist arrives without availability reconfirmation and may exceed openings + 2 when Applications tie at the cut-off (disclosed `tied-at-cutoff`). The Hire Outcome form adds an optional list of shortlisted candidates who were **unavailable when contacted** (`unavailableWhenContacted`).
- 2026-10-31 — Candidate Report (D33, PRD A14, issue 25): the Client's Shortlist view renders one `buildCandidateReport` per member — rank, Panel Score with its scale, each deciding Reviewer's scores and Justifications under anonymous labels A/B/C, spread/min/max, per-question breakdown, panel agreement (OCCC vs threshold, expanded or not), pool and screening facts, Disclosures — plus rate vs budget from the unblinded Application. The narrative slot (rationale, strengths, risks) is empty for now.
- 2026-12-07 — Issue 02 task 5 grilling: the legacy offer, hire and client star-rating code is already deleted and can be read at commit `06f2903`. Hire Outcome replaces the ratings. The Client's candidate list and detail pages show the "unavailable" component until this issue replaces them.
