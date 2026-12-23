# 12 — Money: wallets, funding, payouts

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The money-out side: a **Client** Wallet (funded to spend fees) and a **Reviewer** Wallet (earned, withdrawable). Sieve never pays Professionals — no Professional wallet, earnings, or payout path exists or may be reintroduced (PRD Out of Scope: Client→Professional payment rail).

- **Stripe Connect onboarding**: account link + setup intent + payment method confirmation, stored per **Reviewer** (the payout destination). Clients fund via plain checkout.
- **Wallet**: Client funding via checkout (same webhook-only completion path as issue 04); balance tracked in the Wallet/transactions model.
- **Reviewer payout trigger**: a Reviewer earns a Wallet credit **per completed Assignment (on submission), regardless of concordance or batch outcome** — wired through the reviews feature's service API into payments. No credit is conditional on OCCC.
- **Payout formula**: the per-Assignment payout amount is a named domain rule in `shared/domain` (with tests) so it's never a magic number in a service; the legacy formula is reference material only (ADR-0002).
- **Withdrawal/payout**: Reviewer transfer to the linked account via Stripe; transfer events follow the same webhook-only, idempotent rule.
- All amounts server-computed; no client-supplied amounts anywhere in the flow.
- Old wallet/payout action code replaced — including the legacy Professional earnings paths, which are deleted, not ported; signatures stable by default (ADR-0002).

## Acceptance criteria

- [ ] A reviewer completes Connect onboarding in dev (test mode); no Professional wallet/Connect surface exists
- [ ] Funding a Client wallet completes only via webhook; balance advances correctly
- [ ] A reviewer receives a Wallet credit per completed Assignment — including on batches that expand or shortlist below threshold (amount from the domain rule)
- [ ] Withdrawal to a test account works end-to-end; failed transfer → Wallet state correct
- [ ] Replayed transfer events no-op (idempotency test)
- [ ] Old wallet/payout action code deleted (Professional earnings paths included)

## Blocked by

- `04-commitment-fee-stripe.md`
- `09-review-assignment.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded in part (D13, ADR-0004): Wallets are ledger accounts with derived balances (cached only for user accounts); Reviewer pay is posted on Review acceptance (`postReviewAccepted`) or mid-review cancellation (`postAssignmentCancelledPaid`) with the Job's frozen per-tier payout; payouts post requested/succeeded/failed. Reviewers are EU/US for the pilot, so Stripe Connect is the payout rail. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): Reviewer pay is unchanged and still in month one (Reviewers are paid during the free pilot from `sieve:reviewer-expense`). Client Wallet funding is still built, though unused while the pilot waiver is on.
- 2026-10-31 — Append-only ledger (D13, restated by D29): the ledger repository exposes **no update or delete methods** — only appending balanced Postings by idempotency key. This was decided in D13 but had not been written into this issue.
- 2026-10-31 — Volunteer Reviewers (D34, PRD A15, issue 26): no ledger Posting for a volunteer review — the service builds `postReviewAccepted` / `postAssignmentCancelledPaid` only when `payDueFor` returns an amount. The Job's frozen `reviewerPayout` stays as the list value, so donated value is reportable.
- 2026-12-07 — Issue 02 task 5 grilling: the legacy wallet and payout code is already deleted, including the Professional payments page, and can be read at commit `06f2903`. `/client/payments` and `/reviewer/payments` keep only the balance and history, with a "temporarily unavailable" notice. This issue brings back Client top-up (plain checkout, no saved cards) and Reviewer payouts.
