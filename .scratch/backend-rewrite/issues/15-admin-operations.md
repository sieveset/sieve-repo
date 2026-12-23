# 15 — Admin: payments, reliability, broadcast, settings

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The operational admin surfaces:

- **Payments**: browse Transactions with provider references (event IDs, amounts, states); transaction detail view; reconciliation-friendly.
- **Reviewer reliability**: per-reviewer stats **derived at read time** from participation events (issue 10) + the missed-deadline counter + Wallet history — agreement rate (deciding-panel across concordant and shortlisted-below-threshold outcomes; admin-forced/job-closed excluded), expansion-involvement rate, inconclusive involvement, missed deadlines, earnings. No composite scores are stored.
- **Inconclusive-batch intervention** (PRD story 35): list Inconclusive batches with grace-period elapsed; actions — approve the below-threshold Shortlist, force a re-shortlist, re-run the review (closes this Job and posts a new one), close the Job — calling the service methods built in issue 10.
- **Broadcasts** (`CONTEXT.md`): an Admin writes a message and sends it to a segment. A Broadcast is not a Notification. It gets its own port over the same OneSignal client and never sets `include_unsubscribed`, so Users can opt out. Segments are built on the server from `roles` and `reviewer.active`. Addresses come through issue 02's `RecipientDirectory`, and sends go out in batches.
- **Settings**: a new settings page built on Platform Settings (issue 02 task 3: versioned, published with `publishSettings`). The legacy page and its `settings/global` document are not ported.
- All claim-gated like issue 14; React Query for lists.
- Old admin action code for these areas replaced.

## Acceptance criteria

- [ ] Admin can browse transactions and see provider refs; non-admin rejected
- [ ] Reliability stats for a reviewer match the values derived from participation events and counters (dev data check)
- [ ] An Admin can perform all four Inconclusive-batch actions in dev; each produces its documented batchOutcome/trigger
- [ ] A broadcast to a segment sends via OneSignal (dev app) with correct recipient set
- [ ] An Admin can view the current Platform Settings and publish a new version; non-admin rejected
- [ ] Old admin action code deleted
- [ ] **Launch step:** the pilot Pricing Schedule (with the Fee Waiver) is published in `sieve-prod` before the first Job is approved

## Blocked by

- `12-wallets-payouts.md`
- `14-admin-core.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded in part (D11, D13, D22): reliability stats derive from `PanelDecision` records + Assignment terminal states (removed, rejected, stepped-down, declined, expired). Inconclusive Panel actions are approve / select another trio / cancel with refund. Payments console reads Transactions and ledger Postings; nightly integrity check (Σ entries = 0, cached == aggregated). See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): Admin cancel on a waived Job: no refund choice is shown (`adminRefund` null or false; true is rejected with `adminRefund:fee-waived`). Pricing-schedule settings must expose the `waiver` field; ending the pilot = publishing a schedule with `waiver: null`. Admin views should show list price + waiver per Job.
- 2026-10-31 — Volunteer Reviewers (D34, PRD A15, issue 26): Admin can record a Volunteer Agreement on a recorded consent (`recordedBy: 'admin'`) and revoke one on the Reviewer's request (sets `revokedAt`; affects only later invitations). Also: a research export of Reviews (source data, D29).
- 2026-12-07 — Issue 02 task 5 grilling: the legacy admin settings page is deleted, and the rules deny the legacy `settings` collection. The Settings scope above is rewritten to match.
- 2026-12-08 — Issue 02 task 6 grilling: the seed never runs in production, so `sieve-prod` starts with no Pricing Schedule and no Platform Settings. Publish both before the first Job is approved, because approval freezes them on the Job. The launch step for the pilot schedule is in the acceptance criteria. Use the final prices: the seed's ($995 and $1,320 fees, $155 and $260 payouts) are provisional.
- 2026-12-12 — Issue 02 task 7 grilling: the legacy email-marketing page and `actions/onesignal.ts` are deleted. Its filters never matched the stored values, it took addresses from the users doc, and it had no unsubscribe. The Broadcasts bullet above replaces "Email marketing".
