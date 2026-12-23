# 06 — Jobs: posting wizard → fee-gated publication

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The full Job posting flow on the new architecture, with publication gated on money.

- Wizard steps as thin controllers (scope → skills → categories → budget → commitment → description → review), each validating input and calling the jobs service. The Job declares `hiresRequired` (number of positions to fill, default 1) at posting.
- Job lifecycle on the domain state machine (states and table per issue 01): `draft` while editable; `pending-fee` while the Commitment Fee Transaction is outstanding — Client withdraw from `pending-fee` returns the Job to `draft` (as does a failed fee Transaction, so the Client can retry); **publication happens only when the Commitment Fee Transaction reaches `succeeded`** (event-driven from the payments feature's service API — jobs never reads the transactions collection itself); `closed` is the Admin path (e.g. a `pending-fee` Job whose Client never pays — issue 15); `withdrawn` is the Client's pipeline-stop from `published` onward; draft deletion is a service operation, not a state transition.
- Job edit while in `draft` only.
- Client job list/dashboard queries via named repository methods (client SDK reads its own jobs for the live view, per the Q2 decision).
- Old job actions deleted; their signatures kept stable by default (a page changes only where a clean backend contract requires it — ADR-0002).

## Acceptance criteria

- [ ] A Client posts a Job in dev through the wizard; it stays `draft`, moves to `pending-fee` when the fee session starts, and publishes only when the fee Transaction is `succeeded`
- [ ] If the payment is abandoned, the Job never publishes
- [ ] Edit/withdraw work from the correct states only; illegal transitions throw (state machine tests)
- [ ] A Client cannot act on another Client's Job (Principal ownership tests)
- [ ] Old job action implementation deleted; pages unchanged
- [ ] If PayPal (05) is cut, the commitment step offers Stripe only; the publication gate itself stays provider-agnostic ("a Transaction reached `succeeded`")
- [ ] Legacy access removed in the same change that writes the first new-shaped document: the `jobs` rules, their tests and the `jobs` index are gone, and every remaining page that used them is replaced or shows the shared "unavailable" component (issue 02 task 5). No page loads forever

## Blocked by

- `04-commitment-fee-stripe.md`

## Comments

- 2026-09-29 — Domain-core grilling session: Superseded in part (D2–D5, D14, D15): the Job machine is the 13-state machine in the issue 01 kit (`draft → submitted → awaiting-payment → accepting-applications …`); Job Classification gate before payment (Admin in pilot); Client chooses a Panel Tier ≥ Minimum Tier; price and Job Policy frozen at approval; failed payment stays in `awaiting-payment`, unpaid Jobs expire after 30 days; `openings` 1–3 replaces `hiresRequired`; cancellation/refund rules per D14. Wallet-paid fees post `postFeePaidFromWallet`. See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-08 — Free pilot (D26, PRD A11, issue 01 task 11): two publication paths. **Waived:** the jobs service runs `approveJob` then `publishJob(job, { settlement: 'waived' })` in one Firestore transaction — no payment step, panel invitations go out at approval. **Paid:** unchanged (`settlement: 'paid'` once the fee charge succeeds or the Wallet posting is made). The wizard tells the Client "your Job publishes as soon as Sieve approves it" and shows the list price as waived. The payment-window sweep never sees waived Jobs.
- 2026-11-14 — Infra grilling session (issue 02, ADR-0007, PRD A16): the browser has no Firestore access. The Client's job list and dashboard are server reads (Server Component first render + React Query over a GET route handler for the live view), replacing "client SDK reads its own jobs". Add a `jobs` seed module (sample Job) — moved here from issue 02 because this issue owns the Job repository.
- 2026-12-07 — Issue 02 task 5 grilling: legacy Jobs can't be published any more: the browser may only create, edit and delete the Client's own drafts, and the legacy job actions are deleted. New-shaped Jobs can also be `draft`, so the legacy `jobs` rules must go in the same change that writes the first one. The client job pages lost Pay Now, Mark as Complete, the candidate counts and the Candidates links; bring back only what the new pipeline needs. The legacy code can be read at commit `06f2903`.
- 2026-12-08 — Issue 02 task 6 grilling: this issue comes before 07, so when browser-testing as `seed-client`, the login page still redirects to `/complete-registration`. Ignore it and open `/client/dashboard` directly (checked on the emulators). The sample Job module goes in `packages/core/src/seed/`. For a paid sample Job, freeze its price from `SEED_PAID_PRICING_VERSION`; the current schedule is the waived pilot one.
