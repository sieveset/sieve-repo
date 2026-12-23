# 07 — Users: onboarding with sanitization & anonymous profile

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

Per-role onboarding on the new architecture, with the professional identity pipeline.

- Onboarding actions (client, professional, reviewer) as thin controllers; completion sets the appropriate value(s) in the `roles` array (multi-role capable schema, exclusive flow on paper).
- Professional path: CV upload → extraction → **Sanitization** (PII removal) → AI-generated anonymous bio. Flows are pure Genkit functions in the owning feature with no DB access; the service loads the CV, calls the flow, writes the sanitized profile.
- Tier-1 (synchronous) by default with per-flow timeouts; long-running sanitization runs go through the `aiJobs` outbox (issue 03).
- **Duration budget check (do first):** confirm the Vercel plan's max function duration. Tier-1 assumes flows finish inside it; any flow that can't (Hobby's 10s is likely too tight for LLM calls) is moved to tier-2 via the outbox — this is a per-flow placement decision, verified with a real timed call in dev, not an estimate.
- The sanitized profile is the professional's public face in the pipeline — raw CV data is never exposed to reviewers.
- Profile reads for the authenticated user (client SDK self-reads).
- Old onboarding/complete-registration server logic replaced; signatures stable by default (ADR-0002).
- **Onboarding Notifications** (issue 02 task 7). Onboarding completion sends `welcome` (one per Role) and `reviewer-admission-requested` through the `Notifier`, from `afterCommit`. Welcome follows a Role being granted, not signup, because its wording depends on the Role.
- **Reviewer Admission command** (admin). It records the job-role qualifications and `active`, or the turn-down, and sends `reviewer-admitted` or `reviewer-turned-down` from `afterCommit`. It extends issue 02's `decideReviewerAdmission`, which notifies outside a transaction, so the admin page and action don't change. Decide what a pending applicant holds (suggested: the Reviewer Role, no qualifications, `active: false`).

## Acceptance criteria

- [ ] A new professional completes onboarding in dev: CV processed, PII verifiably removed from the stored profile, bio generated
- [ ] A long sanitization run survives via the outbox (doc created → function executes → profile written)
- [ ] Role changes apply via the `roles` array without re-login; admin claim path for admins confirmed working
- [ ] Reviewer/client onboarding sets correct roles
- [ ] Old onboarding action code deleted
- [ ] Legacy `userType` field gone: no reader or writer left in `src/` (the new users schema and the seed never had it, see 2026-12-02 comment)
- [ ] A user can upload, view and delete their own portfolio files in dev through short-lived signed URLs. The server enforces file type, file size and number of files, and Storage rules still deny all direct browser access
- [ ] Legacy `users` writes (owner and admin) removed in the same change that writes the first new-shaped profile: the rules and their tests are gone, and every remaining page that wrote to `users` is replaced or shows the shared "unavailable" component (issue 02 task 5). No page loads forever
- [ ] Each seeded user (issue 02 task 6) lands on their own dashboard after login, and the README workaround beside the test logins is removed

## Blocked by

- `02-infra-foundation.md`
- `03-aijobs-outbox.md`

## Comments

- 2026-09-29 — Domain-core grilling session: New domain inputs from issue 01: Reviewer profiles need `qualifications` (role + highest Panel Tier), `conflictClientIds`, and `active` for Reviewer Eligibility (D8). Professional onboarding output feeds the frozen **Evidence Package** created when Screening is passed (D16). See `.scratch/backend-rewrite/domain-core-decisions.md` and the issue 01 kit.
- 2026-10-31 — Candidate Report (D33, PRD A14, issue 25): Reviewer onboarding copy states that Clients read Reviewers' justifications under an anonymous label (Reviewer A/B/C), never their identity.
- 2026-10-31 — Volunteer Reviewers (D34, PRD A15, issue 26): a dedicated volunteer-agreement email links to a confirmation page with an explicit **"I agree"** button (never a bare GET link — mail scanners prefetch links); confirming records a `VolunteerAgreement { program, termsVersion, agreedAt, recordedBy: 'reviewer', revokedAt: null }` on the Reviewer. There is no self-service toggle; revocation is by an Admin on request (issue 15). Volunteers need no payout (Stripe Connect) onboarding.
- 2026-11-12 — Infra grilling session (issue 02): **this issue deletes the legacy `userType` field.** Until then the
  users doc carries `roles: Role[]` (authoritative — the only field new code reads) and `userType` as a legacy mirror
  kept solely so un-migrated pages keep routing. When onboarding moves to the new architecture, this issue must:
  (1) stop writing `userType`; (2) migrate every remaining reader in `src/` (routing in `clients/page.tsx`,
  `complete-registration/page.tsx`, and any other hit of `grep -rn userType src`) to `roles`;
  (3) remove `userType` from the users doc schema, its zod parser and the dev seed. Acceptance criterion added below.
- 2026-11-14 — Infra grilling session (issue 02, ADR-0007, PRD A16): profile reads are server reads, not client SDK self-reads. CV and portfolio uploads use **short-lived signed upload URLs** issued by the server (this issue builds the signed-URL helper in `shared/infra`, constrained by content type and size); Storage rules deny all browser access. Duration check: Vercel Hobby during development, Pro before launch (ADR-0008); both allow 300 s per function today — still verify each flow with a real timed call.
- 2026-11-15 — Infra grilling session (issue 02): **role selection is an identity-only action**: guarded by `requireUser()`, not `requireRole`, because a new user has `roles: []` and may not have verified their email yet (`requireRole` rejects unverified users with `email-unverified`). It is the only onboarding step allowed before verification; everything a role unlocks goes through `requireRole`. Verification takes effect on the next request without re-login (`verifySession` re-checks `getUser(uid).emailVerified` while the cookie's claim says unverified). Seeded users are created verified.
- 2026-12-02 — Issue 02 task 3 grilling: **no legacy compatibility, and no `userType` mirror.** The new users doc (`schemaVersion: 1`, `roles`, nested `reviewer`) never had `userType`, so this issue now only moves the remaining legacy readers in `src/` onto `roles`, and the old signup and registration pages stop writing users docs. Users docs written by the legacy pages don't parse (`CorruptDocumentError`), which is accepted (ADR-0002: test data). `UserRepository.save` `set`s the whole document, so this issue owns the users doc's final schema. Admin is never stored in `roles`.
- 2026-12-07 — Issue 02 task 5 grilling: three things for this issue.
  - **Portfolio file upload is off** until this issue builds it (links still work). The new version needs limits on file type, size and number of files, and a way to delete them. Acceptance criterion added.
  - **`users` rules:** this issue removes the write rules. The read rules (owner and admin) stay until issue 28, because over 40 legacy files read the doc. So never store anything in the users doc that its owner may not see.
  - **Phone uniqueness:** not restored by default. If it's needed, prefer SMS verification through Firebase, which allows a number on only one account. An unverified check would run in the profile-saving action, behind `requireUser`, after the login exists but before the profile is saved. It would reserve the normalised number with `tx.create` in the same transaction. Never expose it as a public pre-signup check.
- 2026-12-12 — Issue 02 task 7 grilling: four things for this issue.
  - **Emails.** The welcome and Reviewer "admission requested" emails are deleted in task 7 and come back here (What to build). Name the second `reviewer-admission-requested`: "Reviewer application" is under Avoid in `CONTEXT.md`.
  - **Notification settings.** The rebuilt settings pages don't recreate the per-category notification switches. Notifications can't be opted out of; the only opt-out is for Broadcasts (issue 15). Otherwise a rebuilt "Review opportunities: off" would contradict issue 09's invitation emails.
  - **Admitted email wording.** It says "Until then there's nothing you need to do." Review that line if volunteer consent becomes a step before invitation.
  - **Duration check.** The `Notifier`'s 10 s timeout is held inside the request, because `afterCommit` callbacks are awaited. If the duration check finds the limit tight, drop it to about 5 s.
- 2026-12-12 — Issue 02 task 7 review:
  - **Controller file.** The user actions go in `src/app/actions/users.ts` (ADR-0005), which already holds `decideReviewerAdmission`. Extend that action in place: it has the service's name, so the admin page needn't change.
  - **Decision id.** Add `ReviewerAdmissionDecisionId` to `shared/domain/ids.ts` once the decision is stored. Until then `decisionId` is a plain string, like the other ids that aren't stored entities.
