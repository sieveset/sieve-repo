# 04 — Money: commitment fee end-to-end via Stripe

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The payment spine, with the Commitment Fee as the first vertical flow. This closes the current gap where payment state was recorded by the client arriving at a "success" page.

- `PaymentProvider` interface in the payments feature; Stripe adapter first.
- **Intent, server-side**: starting a fee payment computes the amount from the domain fee rules (never a client-supplied amount), creates a Stripe Checkout session, and writes a `pending` Transaction with the session ID in the same service-owned transaction.
- **Completion, webhook-only**: a Stripe webhook route handler — raw body + `constructEvent` signature verification — calls `transactionService.applyProviderEvent`, the **only** code path that moves a Transaction to `succeeded` (or `failed`).
- **Idempotency by construction**: provider event ID stored on the Transaction; a replayed event finds the same event ID or a terminal state and no-ops. Terminal-state legality comes from the Transaction state machine.
- Success/checkout-redirect pages only *read* transaction status ("confirming…" until `succeeded`); no client-driven money mutation.
- One kill-switch config value that turns payments off (the only runtime flag in the rewrite). There is no old path to fall back to.
- Old client-driven payment completion paths deleted.

## Acceptance criteria

- [ ] Paying the fee in Stripe test mode in the dev environment creates a `pending` Transaction, and the webhook completes it to `succeeded`
- [ ] Replaying the same webhook event changes nothing (stored event ID no-op)
- [ ] A webhook for an unknown/mismatched amount or session is rejected
- [ ] `failed` → `succeeded` is impossible (state machine test)
- [ ] Signature verification: tampered or unsigned webhook requests are rejected
- [ ] Kill-switch turns payments off without a code deploy
- [ ] Success page defines the webhook-lag behavior: polls transaction status for a bounded window showing "confirming…"; on timeout it shows "payment received, confirmation pending — contact us" (never "failed" unless the provider reported failure); stale pending Transactions are resolvable by re-sending the provider event or manual admin reconciliation
- [ ] Old success-page-completion code deleted
- [ ] Production deploys are gated by CI: a push to `main` with red `backend-core` checks does not deploy (Vercel auto-deploy of `main` disabled; deploy hook called by CI after checks pass)
- [ ] Legacy access removed in the same change that writes the first new-shaped document: the `transactions` rules, their tests and the `transactions` index are gone, and every remaining page that used them is replaced or shows the shared "unavailable" component (issue 02 task 5). No page loads forever

## Blocked by

- `02-infra-foundation.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded in part (D2, D13, D18): the fee is the flat per-tier **Evaluation Fee** frozen at Job approval (not 10%). A Transaction is one provider operation (`pending → succeeded | failed | cancelled`); map Stripe events at the **Checkout Session** level (`checkout.session.completed`/`async_payment_succeeded` → succeeded; `expired`/`async_payment_failed` → failed; `payment_intent.payment_failed` is only an attempt). Every succeeded charge also writes a ledger Posting (`postFeePaidByCard`). Illegal transitions from verified webhooks are stored as reconciliation anomalies and acknowledged with 200. Use the issue 01 domain functions. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): the Pricing Schedule may carry a **Fee Waiver** (on for the pilot). Checkout is still built now (agreed deliverable), but the fee amount is `amountDue(job.pricing)`; starting a checkout for a waived Job is refused (the domain already rejects zero-amount Transactions). Seed the dev schedule so both waived and paid Jobs can be exercised.
- 2026-11-14 — Infra grilling session (issue 02, ADR-0008, PRD A17): live money raises deploy risk and the repo has no branch protection (GitHub Free, private). This issue moves Vercel production deploys behind CI: set `git.deploymentEnabled.main: false` in `vercel.json` and add a CI step that calls the Vercel production deploy hook (secret `VERCEL_PROD_DEPLOY_HOOK`) only after the `backend-core` checks pass on `main`. Acceptance criterion added.
- 2026-12-07 — Issue 02 task 5 grilling: the legacy payment code is already deleted (`actions/stripe.ts`, both success pages, every payment button) and can be read at commit `06f2903`. The Stripe packages were removed, so this issue adds back the ones it needs. `vercel.json` was deleted too; recreate it for `git.deploymentEnabled.main: false`. Until this issue, `/client/payments` and `/client/post-job/commitment` say payments are temporarily unavailable.
