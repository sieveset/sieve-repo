# 05 — Money: PayPal behind the PaymentProvider

Status: ready-for-agent

**Cut candidate — first to drop if the month slips (Stripe ships alone).**

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The PayPal adapter behind the same `PaymentProvider` interface already proven by Stripe (issue 04).

- Order create + capture server-side; the `custom_id` carries the Transaction reference.
- Webhook route handler: verify the `PAYPAL-CERT` auth header, fetch the capture from PayPal by ID, and compare amount + IDs before calling the same `transactionService.applyProviderEvent` path Stripe uses.
- Environment-correct client: sandbox in dev, live in prod (replacing the current hard-coded Sandbox environment).
- No new Transaction logic — PayPal events flow through the identical idempotent path.

## Acceptance criteria

- [ ] A PayPal sandbox payment in dev completes a Transaction via the webhook (not via page navigation)
- [ ] Amount/ID mismatch between PayPal's record and the webhook payload is rejected
- [ ] Replayed PayPal notification no-ops
- [ ] Env check: dev uses sandbox, prod uses live credentials
- [ ] Old PayPal actions (client-driven capture) deleted

## Blocked by

- `04-commitment-fee-stripe.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Money model changed (D13, ADR-0004): PayPal charges/refunds are Transactions in the same machine and post to `provider:paypal-clearing`. Same provider-truth anomaly rule as issue 04. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): no scope change; PayPal checkout is only reachable for Jobs without a Fee Waiver.
- 2026-12-07 — Issue 02 task 5 grilling: the legacy PayPal code (`actions/paypal.ts`, `lib/paypal.ts`, the buttons) and packages are already deleted and can be read at commit `06f2903`.
