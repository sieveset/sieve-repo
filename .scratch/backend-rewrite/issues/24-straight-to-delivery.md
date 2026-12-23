# 24 — Domain: straight to Delivery (Availability Reconfirmation removed)

Status: ready-for-human

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A13; decisions D31, D32)

## What to build

When a panel's ranking is final, the Job goes **directly to Delivery** — no reconfirmation wait.

- **Job machine (12 states):** `confirming-availability` and the `deliver` event are removed; `resolve`
  (in-review, expanded-review), `approve-ranking`, `select-trio` and `grace-expired` (escalated) lead to `delivered`,
  carrying the Shortlist and the disclosures. `cancel` no longer lists the removed state.
- **Application machine (8 states):** `ranked`, `reconfirming`, `confirmed`, `unavailable` removed with their events
  and fields. From `in-review`, Delivery applies `shortlist` → `shortlisted` or `pass-over` → `not-shortlisted`, both
  recording rank and Panel Score. `withdraw` / `void` from `screening | qualified | in-review`.
- **Shortlist selection** (replaces reconfirmation planning): from the deciding ranking and the Applications withdrawn
  after Panel Start, the Shortlist is every remaining Application ranked within `min(openings + 2, pool)`; withdrawn
  Applications vacate their place; every Application tied at the cut-off is included (no cap). It reports the
  disclosures it implies: `tied-at-cutoff` (larger than the target because of a tie) and `ranking-exhausted`
  (smaller because withdrawals emptied the ranking). No remaining Application → the Job is cancelled by the system
  with reason `no-available-candidates`.
- **Hire Outcome** gains optional `unavailableWhenContacted` (each a shortlisted Application, no duplicates).
- **Settings:** `availabilityResponseHours` and `reconfirmationAlertHours` removed.

Update `domain-core-spec.md` (§2, §5, §7, §8, §11), CONTEXT-aligned wording, and add notes to issues 10 (resolution → Delivery;
Panel Start nudge to qualified Professionals to withdraw if unavailable), 11 (no reconfirmation sweeps), 13
(Hire Outcome field), 17 (golden path without reconfirmation, with a tie).

## Acceptance criteria

- [x] Job and Application machines match the new tables; generated exhaustive transition tests pass
- [x] Each resolution path (concordant initial, concordant expanded, admin-approved, admin-selected trio,
      grace-expired) delivers in one step with the Shortlist and disclosures recorded
- [x] Shortlist selection: withdrawn Applications are skipped and the next-ranked fill in; a tie straddling the
      cut-off yields a larger Shortlist plus `tied-at-cutoff`; an exhausted ranking yields a short Shortlist plus
      `ranking-exhausted`; an empty one leads to `no-available-candidates` cancellation
- [x] Hire Outcome validates `unavailableWhenContacted` (⊆ shortlisted, no duplicates)
- [x] Reconfirmation code and both settings are gone
- [x] Full suite green (typecheck, lint, Prettier, tests, 100% domain coverage, Stryker ≥ 85%)
- [x] `domain-core-spec.md` and issues 10, 11, 13, 17 updated

## Blocked by

- `19-scored-responses-no-insufficient-evidence.md`
- `23-tie-handling.md`

## Comments

- 2026-10-31 — Implemented on `issue-01-domain-core` (remaining: PR review and a green `backend-core` CI run).
  The Application machine has **8** states (corrected from 9; see D35). Resolution commands take
  `{ shortlist: { shortlistedCount, target } }`; `buildShortlist` returns `members`, `passedOver`, `summary` and
  `disclosures`; Application delivery uses `shortlistApplication` / `passOverApplication`. Gates: 659 core tests,
  100% domain coverage, Stryker 95.43%.
