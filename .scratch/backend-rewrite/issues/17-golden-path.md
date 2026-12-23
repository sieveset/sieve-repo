# 17 — Golden path: full-pipeline regression harness

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The standing regression gate for the whole rewrite:

- **Emulator golden-path script**: against the Firebase Emulator — post Job → pay fee (simulated webhook event) → 10 Applications with skill tests → 3 Review Assignments accepted through the decision gate → 3 blind Reviews → OCCC → Shortlist (Client views the full ranking and adds one ranked candidate) → Hire. Runs in CI; asserts each aggregate's final state.
- **Dev smoke checklist**: a documented manual pass in the dev environment with real integrations (Stripe test mode, real dev Firebase, real LLM calls, OneSignal dev app) — run at the end of every feature swap.
- This suite becomes the **merge gate**: no feature swap merges without its feature tests green and the golden path green.

## Acceptance criteria

- [ ] The emulator script runs the complete pipeline from seeded state and asserts end states for Job, Transactions, Applications, Reviews, the Reviewer Wallet (credited per completed Assignment), and participation events
- [ ] It fails loudly on a broken transition (mutation test: break one state machine, suite goes red)
- [ ] The dev smoke checklist is written and has been run once successfully end-to-end
- [ ] Merge gate rule recorded in AGENTS.md
- [ ] **Launch gate:** Vercel Pro is active on the production project before the first real Client or live payment (ADR-0008, PRD A17)

## Blocked by

- `13-hire-flow.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Golden path changes with the new pipeline: post Job → classify → pay → screening (≥5 qualified) → panel commits → 3 Reviews accepted → OCCC → reconfirmation → Delivery; assert ledger postings and PanelDecision instead of hires and participation events. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): run the golden path twice — under a waived schedule (approve → publish immediately, no Transaction, reviewers still paid) and under a paid schedule (simulated webhook as now) — so the paid path stays proven while production runs waived.
- 2026-10-31 — Straight to Delivery (D32, PRD A13, issue 24): the golden path has no reconfirmation step — concordant panel → Delivery. Add a run with a tie at the Shortlist cut-off (larger Shortlist + `tied-at-cutoff`) and one with a withdrawal after Panel Start (next-ranked moves up).
- 2026-10-31 — Volunteer Reviewers (D34, PRD A15, issue 26): include one volunteer panelist — accepted like the others, counted in the panel and stats, and no Wallet credit.
- 2026-11-15 — Infra grilling session (issue 02, ADR-0008): development runs on Vercel Hobby; **upgrading to Pro is a launch gate** (acceptance criterion added), because Hobby's terms restrict it to non-commercial use.
- 2026-12-08 — Issue 02 task 6 grilling: the seed's current Pricing Schedule is version 2 (pilot, waived); version 1 is paid. The golden path must use the real approval, which freezes the schedule in force, so its **paid run first publishes a paid schedule as the next version** (3). Don't add a version override to approval. The seed is `@sieve/core/seed`, and it has six Senior Reviewers, enough for a panel that loses a Reviewer and then has an Expansion.
