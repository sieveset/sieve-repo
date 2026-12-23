# 02 — Infra: server-owned session & Principal, unit of work, repositories, rules, environments, seed, test harness, notifications

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md` (amendments A16–A17)

## Governing decisions

- **ADR-0005**: code lives in `packages/core` (`@sieve/core`). Shared infra is in `src/shared/infra`; repositories sit beside each feature's `domain/`.
- **ADR-0006**: repositories map with pure `toDoc`/`fromDoc`, parse on read with zod, and version every document.
- **ADR-0007**: server-owned session; the browser has no database or storage access. The transition ends at issue 28.
- **ADR-0008**: Vercel hosting (Hobby while building, Pro before launch), portable by rule.
- **ADR-0003**: Next-specific code stays out of `@sieve/core`, so Cloud Functions can reuse it.
- The decision trail is the 2026-11-12 to 2026-11-15 grilling session (Q1–Q32), summarised in the comments below.

## Human steps (prerequisites; an agent cannot do these)

Task 8 needs all of these. Tasks 1–7 run against the emulator and need none.

- [ ] Create Firebase projects `sieve-dev` and `sieve-prod` (or the nearest free IDs), both on the Blaze plan. Don't create a Realtime Database in either (task 5). `sieve-solutions` is retired after the prod cutover; its data is test data (ADR-0002) and is not migrated. Until then it must take no real signups: its rules are probably open (task 5).
- [ ] Vercel stays on **Hobby** for now. Every step in this issue works on it, and Pro is a launch prerequisite tracked on issue 17 (ADR-0008). Keep the repo under a personal GitHub account, since Hobby can't connect to organization-owned repos. Set the env vars per environment: Production (`main`) gets the prod project, and Preview (every other branch, including `dev`) gets the dev project. Set `SIEVE_ENV` in each.
- [ ] Create a deploy service account per project, and set up Workload Identity Federation for the GitHub repo (no JSON key in GitHub).
- [ ] Create two OneSignal apps (dev, prod).
- [ ] Create the long-lived `dev` branch. Feature PRs target `dev`; releases are `dev` → `main` PRs. There's no branch protection (GitHub Free, private repo); deploy safety comes from CI (task 8 and issue 04).
- [ ] Set the `admin` claim on your own account with `scripts/set-admin-claim.ts` (from task 4). The console stays closed until you do. The account also needs a verified email, and no legacy users doc; the script warns about both.

## What to build

Eight ordered tasks. Each ends with `typecheck:core`, `lint:core`, `test:core` and, from task 3, `test:emulator` green.

### Task 1: Config, Firebase Admin, infra ports, repo hygiene

- **`shared/infra/config`** parses `process.env` with zod once and fails fast, listing every missing or invalid variable. Only plain env vars, with behaviour keyed on our own `SIEVE_ENV=dev|prod`, never `VERCEL_ENV` (ADR-0008).
- **Environment identity assertion:** startup refuses a mismatch between `SIEVE_ENV`, the Firebase project ID, and the Stripe secret key prefix when one is set (`sk_test_` in dev, `sk_live_` in prod). The emulator project `demo-sieve` counts as dev.
  - Dev projects: `sieve-dev`, `demo-sieve`, and `sieve-solutions` until the prod cutover (its data is test data, ADR-0002). Prod: `sieve-prod`. Task 8 corrects the IDs if the real ones differ.
  - It also refuses a `FIREBASE_SERVICE_ACCOUNT_KEY` whose `project_id` isn't `FIREBASE_PROJECT_ID`. The emulators are all-or-nothing: `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST` and `FIREBASE_STORAGE_EMULATOR_HOST` are set together, only in dev and only with `demo-sieve`, and `demo-sieve` is used only with them.
  - The Next app checks the config at server start (`src/instrumentation.ts`), not on the first request that needs it.
- **`shared/infra/firebase`** initialises the Admin app lazily, once. It uses the service-account key when present (Vercel), Application Default Credentials otherwise (Cloud Functions), and the emulators when all three emulator hosts are set (with `demo-sieve`). `src/lib/firebase-admin.ts` becomes a re-export of it, and the `{}` placeholder exports are deleted.
- **Ports**, each with a fake in `test-support`:
  - `Clock.now(): Instant`;
  - `IdGenerator.next(): string` (a Firestore auto-id). Natural-key documents use deterministic ids instead.
  - a structured JSON `Logger` (`info`, `warn`, `error`, plus context such as `requestId` and `uowId`).
- Delete `apphosting.yaml` and the `apphosting` block. `firebase.json` holds only `firestore`, `storage` and `emulators` (issue 03 adds `functions`). `.firebaserc` gets `dev` and `prod` aliases.
- **Lint rules:**
  - Ban `@vercel/*` imports repo-wide.
  - Ban `firebase/firestore`, `firebase/storage` and `firebase/database` imports in `packages/`, `scripts/` and all of `src/` *except* an explicit, checked-in list of legacy files (`eslint/legacy-client-data-sdk-files.mjs`): today's client-SDK users, 109 in `src/` and 2 in `scripts/`. `scripts/` is included because the task 6 seed must go through the repositories. Each feature issue removes its files from the list as it migrates them, and issue 28 deletes the list.

### Task 2: Unit of work

- **`UnitOfWork.run<T>(work: (tx: Tx) => Promise<T>): Promise<T>`**, backed by `db.runTransaction`. This is the only transaction primitive. There's no batch API: a transaction with no reads behaves as an atomic batch.
- **Staged writes:** `tx` writes (`set`, `create`, `update`, `delete`) are buffered in memory and applied to the Firestore transaction after `work` returns. Services joining one `Tx` can then read and write in any order, while Firestore's rule that every read comes before the first write still holds. The Node SDK throws `"Firestore transactions require all reads to be executed before all writes."` otherwise.
  - Reading a document already staged in the same `Tx` throws **`ReadAfterStagedWriteError`**. Pass the domain object along instead of re-reading it.
  - A second staged write to the same document in one `Tx` throws **`DuplicateStagedWriteError`**.
- **`tx.afterCommit(fn)`** queues side effects. Callbacks from failed attempts are discarded. The committed attempt's callbacks run once, in order, after commit. A failing callback is logged with the `uowId` and never rethrown, because the business change is already committed.
- **Rules for callers**, documented on the port:
  - Repository writes require a `Tx`; reads take an optional one.
  - A service method that may join a larger operation accepts an optional `tx`. This is how cross-feature atomicity works without one feature touching another's repository.
  - Read `now` once, *before* `run`.
  - No provider calls (Stripe, OneSignal, Genkit) inside `run`. A side effect that must not be lost goes through the issue 03 outbox, written inside the `Tx`.
  - Firestore limits, from the current docs: 10 MiB per request (index entries count toward it); 270 s per transaction with a 60 s idle timeout; 20 s lock deadline; the body may run up to 5 times (`DEFAULT_MAX_TRANSACTION_ATTEMPTS`). No write-count limit is documented any more.
- An **in-memory fake `UnitOfWork`** in `test-support` enforces the same two staged-write rules and the same `afterCommit` behaviour.
- **`Tx` surface** (backend-neutral, so the fake needs no Firestore references):
  - `docRef(collection, id, …)` builds a validated document path; subcollections add more pairs.
  - `get(ref)` returns the raw `DocumentData` or `undefined`, for `fromDoc` to parse.
  - `set` replaces the whole document (no merge), `create` fails on an existing one, `update` replaces top-level fields only (no dotted field paths, ADR-0006), `delete`.
  - No queries or `getAll` inside a `Tx` yet; the first feature that needs them adds them.
- **One staging core** holds the write buffer, both staged-write rules and the `afterCommit` queue. Only the backend differs: the Firestore `Transaction`, or the fake's in-memory document map (which tests can seed and inspect).
- **Errors** (plain `Error` subclasses, not `DomainError`, so `action()` maps them to `internal`): `ReadAfterStagedWriteError`, `DuplicateStagedWriteError`, `TxClosedError` (any call on a `Tx` after its attempt ended), `DocumentAlreadyExistsError` (`create` on an existing document; Firestore's ALREADY_EXISTS) and `DocumentNotFoundError` (`update` on a missing one; Firestore's NOT_FOUND). A nested `run` inside `work` is not detected; it's a documented rule.
- **`afterCommit` callbacks** (`() => void | Promise<void>`) are awaited one after another, after commit and before `run` resolves: on serverless, work left running after the response can die. A failure is logged at `error` with the `uowId` and the rest still run. That is the only log line. The `uowId` comes from the injected `IdGenerator`, one per `run`.
- **Retries:** the fake reruns `work` up to 5 times on the error codes the SDK retries (`isRetryableTransactionError`), with a fresh buffer and queue each attempt. The contract suite simulates a failed attempt by throwing `{ code: 10 }` (ABORTED), which the SDK also retries.
- **Fake data fidelity:** the fake deep-copies on write and read (keeping `Timestamp` instances, turning a `Date` into a `Timestamp`) and rejects `undefined` field values and class instances, as the Admin SDK does. The check runs at staging, so both backends refuse the same values. Tests can `seed` and `peek` the fake's documents.
- **Minimal emulator harness, moved here from task 3** so the Firestore `UnitOfWork` is built test-first against the real thing: `firebase-tools` pinned, the Firestore emulator in `firebase.json`, the `core-firestore` Vitest project (`fileParallelism: false`, a REST clear in `beforeEach`), and `npm run test:emulator`. `test:core` excludes `core-firestore`, so the pre-push hook stays emulator-free.
- **Layout:** `shared/infra/uow/`: the port (`unit-of-work.ts`), `errors.ts` and `firestore-unit-of-work.ts`, all exported as `@sieve/core/infra/uow`; the internal staging core (`staging.ts`) and `grpc-status.ts`, not exported; `test-support/fake-unit-of-work.ts` and `test-support/unit-of-work.contract.ts` (`describeUnitOfWorkContract`).

### Task 3: Repository primitive, three repositories, emulator harness

- **The repository primitive is a set of helpers, not a base class**, in `shared/infra/persistence/` (exported as `@sieve/core/infra/persistence`):
  - `Instant` ↔ Firestore `Timestamp` (`instantToTimestamp`, `timestampToInstant`, a zod `instantSchema`);
  - `Money` ↔ `{ amountMinor, currency }` (`moneySchema`);
  - `CorruptDocumentError { collection, id, issues }` and `parseDoc(collection, id, schema, data)`;
  - the `schemaVersion: 1` literal, carried by every document;
  - `VersionedDocuments`, shared by the two versioned repositories (below).
  - Each collection has one `<collection>.schema.ts` and one `<collection>.mapper.ts`, private to the owning feature. Each repository is a plain class.
- **`fromDoc` checks shape only**: zod, with enums taken from the domain's const tuples. Domain validation (`validatePlatformSettings`, `validatePricingSchedule`) runs on write, so tightening a domain rule later never makes stored versions unreadable.
- **No legacy compatibility.** A document without `schemaVersion: 1` in the new shape is a `CorruptDocumentError`. The users docs the legacy pages write don't parse, and accepting that is deliberate (ADR-0002): signing in with a legacy account breaks once task 4 wires sessions.
- **Reads without a transaction** go through a `DocumentReader` port, `get(ref)`, with the same signature as `tx.get`. It has a Firestore implementation and one built on the fake's document map. Repositories read with `(tx ?? reader).get(ref)`. Its tests join the unit-of-work contract.
- **`Role`**: `ROLES = ['client', 'professional', 'reviewer']` in `shared/domain/role.ts`. Admin is never stored in `roles`; it comes from the `admin` claim only.
- **New `features/users` slice** with `UserRepository`:
  - `features/users/domain/user.ts` defines `User { id, roles, reviewer: { active, qualifications, conflictClientIds, volunteerAgreement } | null }` and `toReviewerProfile(user)`. `users` comes last in the lint dependency order (after `reviews`), so its domain may import `reviews/domain` types.
  - The users doc holds `schemaVersion`, `roles` and the nested `reviewer` map. There's no `userType` field: the new code neither reads nor writes it, and the legacy pages keep their own. Issue 07 owns the final schema.
  - `get(uid, tx?)`, `loadRoles(uid)` for the auth port (a missing doc gives `[]`), and `save(tx, user)`, which `set`s the whole document. Its only caller in this issue is the task 6 seed.
- **Versioned documents:** `platformSettingsVersions/{N}` with the pointer `platformSettings/current { currentVersion }`, and `pricingScheduleVersions/{N}` with `pricingSchedules/current`. The legacy `settings/global` is left untouched.
  - Version documents are immutable and written with `create`, so two concurrent publishes of the same N fail with `DocumentAlreadyExistsError`. Each one also stores `publishedAt` and `publishedBy`, for audit only.
  - `getCurrent()` returns `undefined` when nothing is published; there's no fallback to `DEFAULT_PLATFORM_SETTINGS`. Publishing with no pointer gives version 1.
- **`PlatformSettingsRepository`** is in `shared/infra/settings`. **Demonstration of a multi-document transaction:** `publishSettings({ uow, repository }, next, actor, now)` in `shared/infra/settings/publish-settings.ts`:
  - `next` has no `version`, and `now` is read before `run`;
  - an actor who isn't an admin gets `ActorNotAllowedError('platform-settings', 'publish-settings', kind, 'actor-kind')`. It's thrown directly, because `assertCommandActor` needs a state machine and settings have none;
  - inside one unit of work it reads the pointer, sets `version = current + 1`, runs `validatePlatformSettings`, creates the version document and moves the pointer.
- **`PricingScheduleRepository`** is in `features/jobs/repositories`, where the `PricingSchedule` type lives, and is versioned the same way. It has no publish service: the admin issue adds one, and the seed writes through the repository.
- **Contract tests:** there are no fake repositories. Each real repository runs on the fake backend (Vitest project `core`) and on Firestore (project `core-firestore`), through one `describe<X>RepositoryContract` per repository in `test-support`; the `UnitOfWork` already has one. Service tests later use the real repositories over the fake unit of work. Mappers stay private and are tested through these suites: the fake runs at unit-test speed, and that keeps the tests at a public seam. The two versioned repositories share one suite (`describeVersionedRepositoryContract`), each with its own fixtures.
- **Emulator harness** (task 2 delivers the Firestore-only part; this task adds Auth and Storage and the CI job):
  - `firebase.json` emulators: Auth (9099), Firestore, Storage (9199). Project `demo-sieve`; the `demo-` prefix means no real project and no credentials.
  - No rules file is needed yet: under a `demo-` project the Storage emulator starts with open default rules (Firestore warns and allows everything). The Admin SDK bypasses rules anyway, and task 5 adds both rules files.
  - `npm run test:emulator` runs `firebase emulators:exec --only auth,firestore,storage --project demo-sieve "vitest run --project core-firestore"`.
  - Smoke tests: create an Auth user, and write then read a Storage object.
  - Each `*.firestore.test.ts` file clears Firestore through the emulator's REST endpoint in `beforeEach`, and the project runs with `fileParallelism: false`.
  - `firebase-tools` is pinned as a devDependency.
  - A new `emulator` job in `backend-core`, in parallel with `core`: Temurin JDK 21, emulator JARs cached and keyed on the `firebase-tools` version, then `test:emulator`.

### Task 4: Auth, sessions, guards, controller helpers

- **The logic lives in `@sieve/core`, the Next app is thin glue.** `src/` has no test runner, so everything worth testing is framework-neutral and tested in `packages/core`. `src/server/*` only connects it to `cookies()`, `cache`, `'use server'` and `Response`.
- **`shared/infra/auth`** (exported as `@sieve/core/infra/auth`, no Next imports). It takes the Admin SDK's `Auth`, narrowed with `Pick`, not a hand-written port; there is no fake of Firebase Auth.
  - **`verifySession(deps, cookie)`** returns a `Principal { uid, roles, isAdmin, emailVerified }`, or `null` for an anonymous visitor:
    - It verifies with `verifySessionCookie(cookie, checkRevoked: true)`.
    - A missing, malformed, expired or revoked cookie, and a disabled or deleted user, give `null`. Any other failure (network, misconfiguration) is rethrown and becomes `internal`. The SDK reports a failure to fetch Google's public keys as `auth/argument-error`, like a forged cookie; that one is rethrown too.
    - `isAdmin` comes from the `admin` custom claim only.
    - `roles` comes from the injected `loadRoles` port; a missing users doc gives `roles: []`. A legacy users doc is still a `CorruptDocumentError` (task 3), admins included: there's no fallback.
    - **`emailVerified` takes effect immediately:** when the cookie's claim says unverified, re-check `getUser(uid).emailVerified`. Verified users never pay for the extra call.
  - **`mintSession(deps, idToken)`** verifies the ID token with `checkRevoked: true`, refuses one whose `auth_time` is more than 5 minutes old, and returns a **7-day** session cookie value. A refused token is an `UnauthenticatedError`.
  - **`endSession(deps, cookie)`** revokes the user's refresh tokens, which ends their sessions on every device. A missing or invalid cookie is a no-op. It never loads roles, so a corrupt users doc can't stop a sign-out.
  - **Guards** take `Principal | null`:
    - `requireUser(p)` is identity only and returns the Principal.
    - `requireRole(p, role)` returns an Actor in that capacity.
    - `requireAdmin(p)` returns the admin Actor.
    - They throw `UnauthenticatedError`, or `ForbiddenError` with `code: 'forbidden' | 'email-unverified'`. `requireRole` and `requireAdmin` reject unverified users. The Role or claim is checked first: someone who lacks it gets `forbidden`, because verifying their email wouldn't help.
  - **`setAdminClaim`** (below).
  - Controllers, not services, build the Actor by choosing the guard (the `actor.ts` doc comment is already updated).
  - **Identity-only paths** (`requireUser`) are resending verification and **role selection** (issue 07). A new user has `roles: []` and may be unverified, so `requireRole` would block them. The two session actions are `'public'`: one creates the identity, and the other must work with an expired cookie.
- **`shared/infra/controller`** (exported as `@sieve/core/infra/controller`):
  - **`runAction`** returns `ActionResult<T> = { ok: true; data: T } | { ok: false; error: { code; issues?; ref? } }` and never throws. **`runQuery`** returns the same result with its HTTP status.
  - `auth` is required: a guard, or `'public'`, so leaving it out is a type error. The guard runs before the input is parsed.
  - The codes and statuses:

    | Error | `code` | Status |
    |---|---|---|
    | `UnauthenticatedError` | `unauthenticated` | 401 |
    | `ForbiddenError` | `forbidden`, `email-unverified` | 403 |
    | zod input | `invalid-input`, with `issues` | 400 |
    | `ValidationError` | `validation-failed`, with `issues` | 400 |
    | `ActorNotAllowedError` | `actor-not-allowed` | 403 |
    | `IllegalTransitionError` | `illegal-transition` | 409 |
    | `GuardViolationError` | `guard-violation`, its violations as `issues` with an empty `path` | 409 |
    | `InvariantViolationError`, `CorruptDocumentError`, anything else | `internal`, with a `ref` | 500 |

  - `issues` is always `{ path, code }[]`. Only `internal` errors are logged, with the `ref` as `requestId`. The message never leaks.
- **Next app, `src/server/`:**
  - `getPrincipal` (`auth.ts`) is `verifySession` on the `__Host-session` cookie, wrapped in React's `cache`. It isn't in a `'use server'` file, which would make it a public endpoint.
  - `action({ input, auth, handler })` and `query({ input, auth, handler })` (`controller.ts`) wrap the core functions. `query()` is for **GET route handlers**, which React Query uses. Reads never go through server actions, which Next dispatches one at a time per client.
  - **`createSession`** and **`destroySession`** server actions (`session-actions.ts`). The cookie is `__Host-session` (httpOnly, Secure, `Path=/`, SameSite=Lax, 7 days). `destroySession` always clears the cookie; if revocation fails it still clears it and returns `internal`.
  - `__Host-` requires Secure. If a browser rejects it on `http://localhost` (Safari has), run `next dev --experimental-https`.
- **Transition wiring (ADR-0007)**, in `src/lib/session-client.ts`:
  - `establishServerSession(user)` calls `createSession`. It runs right after a real sign-in (password, Google popup, new account) on the login, signup and admin-login pages, and nowhere else: an older client login fails the 5-minute check. If it fails, the client is signed out and the page shows an error.
  - `signOutEverywhere()` calls `destroySession` and then the client `signOut`, even when the first fails. It replaces every legacy `signOut` call.
    From a page behind a server gate, leave with `window.location.assign`, not `router.push`: clearing the cookie makes Next re-render that page, and the gate's redirect colliding with the client navigation can leave a blank page.
  - `handleUnauthenticated()` signs the client out and redirects to `/login`. The first migrated page uses it when an action returns `unauthenticated`.
  - The client SDK stays signed in for legacy pages until issue 28. Users already signed in get a cookie at their next sign-in.
- **Admin:**
  - **`scripts/set-admin-claim.ts <uid|email> [--remove]`** merges with the user's other claims. Granting takes effect at the next sign-in. Removing also revokes refresh tokens, so the session ends on the next request. It warns, without changing anything, when the email is unverified or the users doc doesn't parse: either keeps that account out of the console.
  - **The console is gated on the server.** Its pages move to the route group `src/app/admin/(console)/` (same URLs), whose server layout calls `requireAdmin`. `admin/login` and `admin/forgot-password` stay outside it. A refused visitor goes to `/admin/login`, with `?error=forbidden` or `?error=email-unverified` when signed in.
  - **The layout gate protects the UI, not the data.** Next doesn't re-run layouts on every navigation, so each admin action, query and page that loads data on the server calls its own guard.
  - The hardcoded `admin@sievescientific.com` checks are deleted. `/login` sends admins to the console by reading the claim in the browser, for navigation only.
  - The legacy actions that only admin pages call (`sendBroadcastEmail`, `forceStartReview`, `triggerAiVetting`, `shortlistCandidate`) get a `requireAdmin` check. The other legacy actions don't check their caller. Task 5 deletes every legacy action that needed anonymous Firestore access, including the last three above; `sendBroadcastEmail` uses the Admin SDK and stays.
- **Test seams:** the guards; `verifySession`, `mintSession` and `endSession` over a stub `Auth`, and again on the Auth emulator; `runAction` and `runQuery`; `setAdminClaim` on the emulator. The Next glue, pages and cookie options have no automated tests: `tsc`, `next build` and a local run against the emulators cover them.

### Task 5: Security rules, and removal of the legacy code they would break

The rules protect the new projects from day one, so they're written for the code worth keeping, not for everything the legacy app did. Code that would need unsafe access is deleted first (ADR-0002). Anything deleted here can be read at commit `06f2903`.

**Principles**

- The only facts the rules trust are the caller's uid and the admin check. The legacy `userType` is written by the user, so it proves nothing.
- `getPrincipal()` plus a guard is the only way the server identifies a caller. Identity never comes from action input, and no legacy identity helper is added.
- The browser never writes money, Applications, Review Assignments or review scores.
- No page may load forever or leave an unhandled error when a read is refused.
- No rules are deployed in this task. Task 8 does that through CI.

**Work order:** two commits, with `tsc`, lint, the existing tests and `next build` after each. (a) Removals and page edits. (b) Rules, indexes, configuration and rules tests, written test-first against the code that's left. The full browser run follows (b); page problems it finds go in a separate small commit.

#### 5a. Removals and page edits

**Delete these pages and routes**, with every link to them:

| Path | Why |
|---|---|
| `review-jobs`, `reviewer/find-jobs`, `reviewer/application/[applicationId]`, `reviewer/jobs/[jobId]/candidates/layout.tsx` | Panels are invite-only (D8, PRD A6), so Reviewers never browse or join Jobs. `roles/page.tsx` sends Reviewers to `/reviewer/dashboard`. |
| `messages` | Its anonymity depends on reading the other user's doc, which is now refused. Issue 18 starts fresh. |
| `notifications`, plus the bell, badge and listener in the header and the client, professional and reviewer layouts | Nothing creates these docs; task 7 uses email and push. |
| `client/payments/success`, `client/post-job/success` | They credited a wallet from the URL, and published a draft without checking payment. |
| `client/jobs/[jobId]/review` | Client star ratings are replaced by Hire Outcome. |
| `professional/payments` | Sieve never pays Professionals. |
| `admin/(console)/careers`, `admin/(console)/settings` | Careers is cut (PRD). Issue 15 builds settings on Platform Settings. |
| `api/cron` | Its tasks can't reach Firestore any more. Issue 11 replaces them. |

**Delete this code:**

- All ten server-side files that used the client SDK with nobody signed in: `actions/applications.ts`, `actions/jobs.ts`, `actions/reviews.ts`, `actions/stripe.ts`, the `occc`, `ai-occc`, `process-reviews`, `match-and-notify` and `vetting` flows, and `lib/cron-tasks.ts`.
- `generate-test-flow.ts`, `actions/paypal.ts`, `lib/paypal.ts` and `vercel.json` (it held only the cron entry; issue 04 adds one back).
- `components/ReviewCard.tsx`, and the new-message template and any other template in `lib/notification-service.ts` that nothing calls afterwards.
- `lib/occc_js/`, `lib/occc.ts`, `scripts/benchmark_occc.ts` and `benchmarks/benchmark_occc.ts`. The PRD deletes these legacy OCCC copies once the AI flows stop using them; `packages/occc` is the real one.
- `scripts/test-ai-shadow-system.ts` with its `scripts/README.md`, `scripts/verify-occc-workflow.ts`, `scripts/seed_agreement.ts`, `tests/agreement_test.spec.ts` and `tests/occc_workflow.spec.ts`. The last four run the deleted review flow, some of it against `sieve-solutions`.
- The deleted flows' imports in `src/ai/dev.ts`.
- From `src/lib/firebase.ts`: the Realtime Database (import, `databaseURL`, `rtdb`, and the `NEXT_PUBLIC_FIREBASE_DATABASE_URL` variable) and Storage (import and export).
- Packages nothing imports afterwards: PayPal, Stripe, `simple-peer` with its types, and `unique-names-generator`. Keep `uuid`.
- Every deleted or cleaned file's entry in `eslint/legacy-client-data-sdk-files.mjs`.

**Replace with one shared "unavailable" component**, keeping none of the old data code: the Client's candidate list and candidate detail pages, the Reviewer's applicant list and review page, `professional/apply` and `professional/apply/test`.

**Edit these pages:**

- **Client names:** remove the lookup and always show "Private Client" in `find-jobs`, `jobs/[slug]`, `professional/find-jobs`, `professional/dashboard` and `professional/manage-jobs`.
- **`jobs/[slug]`** also filters on `status == 'open'`.
- **`signup`** loses its duplicate-phone query, which searched all users anonymously.
- **Client dashboard, job list and analytics; reviewer dashboard and job list:** remove the candidate counts. Don't show 0.
- **Client job pages:** Edit and Close appear only on drafts. Remove Pay Now, Mark as Complete, the Candidates links and the whole "Hired Professional" card. The edit flow stops saving `id`.
- **`client/payments`:** remove every payment and saved-card control and the settings read, and show "payments are temporarily unavailable". The balance and history stay.
- **`client/post-job/commitment`:** remove the payment, publish and offer code and the settings read. It says the draft is saved and payments are temporarily unavailable.
- **`reviewer/payments`:** remove the Stripe, payout-method and withdraw controls, and show "payouts are temporarily unavailable". The history stays.
- **`professional/manage-jobs`:** remove Withdraw, Accept/Decline offer and review progress. **`reviewer/manage-jobs`:** remove the unused `handleWithdraw`.
- **`professional/profile` and `professional/jobs/[jobId]`:** remove the client review sections and queries.
- **`professional/dashboard`, `professional/manage-jobs`, `professional/jobs/[jobId]`, `reviewer/dashboard` and `reviewer/manage-jobs`:** show "Job unavailable" when a Job read is refused.
- **Portfolio pages** (onboarding, reviewer-onboarding, and both `profile/edit` ones): remove file upload and keep links.
- **Blog:** the post page uses only the server's result and shows "not found" when there's no published post. Remove the read count everywhere (home page, blog list, post page, admin blog).
- **Admin Jobs and AI reviewer pages:** remove the AI vetting, start review and shortlist buttons.

**What stops working, and which issue brings it back**

| Flow | Back in |
|---|---|
| Paying a fee | 04 (PayPal: 05) |
| Publishing a Job | 06. Until then every new Job stays a draft. |
| Portfolio file upload | 07 |
| Applying, Screening, withdrawing an Application | 08 |
| Invitations, Reviews, the Reviewer's view of candidates | 09 |
| OCCC, Expansion, Shortlist | 10 |
| Deadline sweep | 11 |
| Wallet top-up, Reviewer payouts | 12 |
| The Client's view of candidates | 13 |
| Admin settings | 15 |
| Messaging | 18 (optional) |
| Welcome and Reviewer "admission requested" emails (removed in task 7) | 07 |
| Admin email broadcast (removed in task 7) | 15 |
| Saved Client cards (Clients pay through Stripe Checkout), offers and hiring, client star ratings, Professional payouts, careers, in-app notifications, AI vetting | Not planned |

#### 5b. Rules, indexes and configuration

**`firestore.rules`** denies everything by default. Each block below is marked `// LEGACY — removed by issue NN`. "Admin" means the `admin` claim plus a verified email, the same as `requireAdmin`. "New-shaped" means the doc has `schemaVersion`.

| Collection | Read | Write | Removed by |
|---|---|---|---|
| `users` | Owner (also when the doc doesn't exist yet) and admin. Only admins list. | See below | Writes 07, reads 28 |
| `jobs` | Anyone, if `open`. The owning Client. Admin. | See below | 06 |
| `applications` | The Professional who applied. Admin. | Nobody | 08 |
| `reviewAssignments` | The assigned Reviewer. Admin. | Nobody | 09 |
| `transactions` | The owner. Admin. | Nobody | 04 |
| `categories`, `testimonials`, `content` | Anyone | Admin | 16 |
| `posts` | Anyone, if `published`. Admin. | Admin | 28 |

- **`users` writes:**
  - A new-shaped doc is read-only to every browser, admins included, and no browser can add `schemaVersion`.
  - The owner may create or update only these fields: `uid`, `name`, `email`, `country`, `phone`, `userType`, `profileCompleted`, `createdAt`, `onboardingStep`, `profession`, `experienceLevel`, `serviceOfferings`, `skills`, `bio`, `languages`, `personalDetails`, `cv`, `portfolio`, `companyDetails`, `notificationSettings`, and `status`. This list was checked against every page that saves to `users`.
  - On an owner's write, `name`, `email`, `userType` and `companyDetails.name` must be text if they're set, `companyDetails` a map and `createdAt` a timestamp. The admin lists read them from every user, so one bad value would break a whole list. They may be missing, and the text ones may be null: a Google account may have no display name.
  - The owner may only take `status` from absent to `Pending`. Changing or removing an existing one is admin-only.
  - So `roles`, `reviewer`, `walletBalance`, `stripeAccountId`, `stripeCustomerId`, `payoutMethods`, `paymentMethods` and the counters are all refused.
  - An admin may change only `status`, and may delete the doc. An owner can't delete their own.
- **`jobs` writes:**
  - A new-shaped doc can't be updated or deleted by any browser, admins included, and no browser can add `schemaVersion`.
  - On create, the only fields allowed are `title`, `categories`, `skills`, `scope`, `budget`, `description`, `attachmentName`, `clientId`, `status`, `slug` and `createdAt`. `clientId` must be the caller, `status` must be `draft`, `title` must be text (on update too) and `createdAt` a timestamp.
  - The owner may update and delete only their own drafts. `clientId`, `status`, `slug` and `createdAt` never change.
  - An admin may delete, but not edit.
- **No block, so denied to everyone, admins included:** `testSessions`, `reviews`, `notifications`, `careers`, `settings`, `conversations`, `calls`, and every new collection.

**`storage.rules`** denies every read and write. That is already its final state for issue 28.

**No Realtime Database** is created in the new projects, so it needs no rules file.

**`firestore.indexes.json`** is built from the queries that survive 5a. It was checked against all of them on 2026-12-08, and task 8 confirms it on `sieve-dev`.

| Index | Removed by |
|---|---|
| `applications` (`jobId`, `status`) | 08 |
| `applications` (`userId`, `appliedAt` desc) | 08 |
| `jobs` (`clientId`, `createdAt` desc) | 06 |
| `reviewAssignments` (`reviewerId`, `assignedAt` desc) | 09 |
| `transactions` (`userId`, `date` desc) | 04 |
| `posts` (`status`, `createdAt` desc) | 28 |

**Configuration**

- `firebase.json` references both rules files and the indexes file. In the same change, `.firebaserc` loses its `default` (`sieve-solutions`) and keeps `dev` and `prod`, so a bare `firebase deploy` fails.
- `src/lib/firebase.ts` connects Auth and Firestore to the emulators when the project ID is `demo-sieve`, and never otherwise.
- A narrow ESLint exception lets only the rules test files import `firebase/firestore` and `firebase/storage`. `import-bans.test.ts` covers it.

**Removing a block later.** The issue named in the tables does all of this in one change: it removes the block, its tests and its indexes, and either replaces every remaining page that uses the collection or switches it to the "unavailable" component. The new repository and the legacy block never overlap. Some admin pages are therefore unavailable until issues 14 and 15; use the Firebase console until then.

#### Tests and checks

Two seams, both on the emulators with `@firebase/rules-unit-testing` 4.0.1 (the version for Firebase 11), in `*.firestore.test.ts` files so `test:emulator` and CI run them.

1. **`firestore.rules`**, as an anonymous visitor, the owner, another user, an admin, and an admin with an unverified email. Every block gets at least one allow test. Allowed lists run the same filters, sorting and limits as the remaining pages. Deny tests:
   - **Anonymous:** reading `users`, `applications`, `transactions`, `reviewAssignments` or `testSessions`; any write to those or to `jobs`.
   - **`users`:** another user's read or write; a non-admin list; adding `schemaVersion` or `roles`; setting or changing each money field on create and update; changing or removing a `Suspended` status; deleting your own doc; any browser write to a new-shaped doc.
   - **`jobs`:** an anonymous visitor or another Client reading a draft; publishing your own draft; changing `clientId`; editing a non-draft; adding `schemaVersion`; an admin deleting a new-shaped Job (deleting a legacy one is allowed).
   - **`applications` and `reviewAssignments`:** reads by another Professional, another Reviewer and the Job's Client; a non-admin listing everything; every write, admins included (creating an assignment, review scores, Shortlist statuses).
   - **`transactions`:** another user's read; create, update and delete by anyone.
   - **Content:** an anonymous read of an unpublished post; a write by a non-admin; a write by an admin with an unverified email.
   - **Denied to everyone:** `reviews`, `notifications`, `careers`, `settings`, `conversations`, `calls` and an unknown collection.
2. **`storage.rules`:** upload, read, list and delete are refused for an anonymous visitor, a signed-in user on their own `portfolios/{uid}/` path, and an admin. The `chats/` and `careers/` paths are refused too.

Page edits have no test runner, and no Playwright tests are added (PRD). They're covered by `tsc`, lint and `next build` with no Stripe or PayPal variables set, then a browser run against the emulators:

- Use legacy-shaped accounts and sample docs: an open Job, a draft, an Application, a Review Assignment and a Transaction.
- Open every remaining page as a signed-out visitor, Client, Professional, Reviewer and admin. Nothing loads forever, and the console shows no unhandled permission errors.
- Check signup, login, saving a profile, and creating and editing a draft.
- Record the results in the comments below.

The emulator doesn't enforce composite indexes, so missing ones are caught by the task 8 smoke check.

#### Accepted risks

- `sieve-solutions` keeps its current, probably open, rules until it's retired after the prod cutover. It must hold only test data and take no real signups. The new rules are never deployed there.
- After an admin claim is removed, the rules may accept the old ID token for up to an hour. The server refuses it immediately.
- A Professional's own legacy Application contains Reviewer ids, and a Client's own legacy Jobs may contain `candidateAverages` and `occcIncludedReviewers`. This is test data that nothing writes any more, and the ids can't be resolved to a person.
- Rules don't cover server endpoints. The AI profile flows (until issue 07) and the email actions and `/api/send-email` (until task 7) still don't check their caller.
- **Admission emails (task 7).** Until issue 07, the admission emails action can't confirm that the target uid has a pending request. An admin can send either email to any verified uid. Mitigations: admin-only, sent only after the page's write succeeds, and one audit log line per send. Issue 07's Reviewer Admission command removes this.

### Task 6: Seed

**Where it lives**

- The seed is `packages/core/src/seed/`, exported as `@sieve/core/seed`. `scripts/seed.ts` is a thin wrapper, like `set-admin-claim.ts`: it connects the real clients and prints the result.
- `runSeed(deps)` takes its dependencies (config, environment, Auth, `UnitOfWork`, `DocumentReader`) as arguments. The config is the one that created the Firebase clients.
- Lint rules: the seed imports features only through their `index.ts`. `features/`, `shared/` and the Next app can't import the seed.
- Later issues add their own modules: sample Job in 06, Question Bank and applications in 08, rubric and a panel-ready scenario in 09 and 17.

**Where it may run**

- Only on `demo-sieve` (the emulators) and `sieve-dev`. Every other project is refused before any write, including `sieve-solutions`, which the app config still counts as dev. There is no override flag.
- The allowlist is built from `EMULATOR_PROJECT_ID` and `DEV_PROJECT_ID` in `shared/infra/config`, so task 8 corrects the ID in one place.

**Options**, checked by the seed (not the app config) before any write. This is an exception to ADR-0008, which has `shared/infra/config` parse every variable: these are inputs to one script, and the app never reads them.

- **`SEED_PASSWORD`** must have at least 12 characters. `sieve-dev` requires it, and refuses the documented emulator password. On the emulators it's optional, and the default is in the README. No log line or error contains the value.
- **`SEED_EMAIL_TEMPLATE`** must contain `{id}`. The default is `{id}@sieve.test`, a reserved domain that never delivers.

**What a rerun does.** A second run changes nothing and keeps sessions alive. Records the seed doesn't own are never touched.

| Data | Rerun |
|---|---|
| Users docs, categories | Reset to the seed values. The stored users doc isn't parsed, so a corrupt one is repaired too. |
| Auth accounts | The email (compared in lowercase), the verified flag and the `admin` claim are repaired if they differ. The claim goes through `setAdminClaim`, and is removed from seeded users who aren't admins. |
| Passwords | Set only when an account is created, because setting one again ends the user's sessions. To change it, delete the account and rerun. The seed reports that existing passwords were kept. |
| Settings and pricing versions | Validated, then created if missing. A stored version with other content, as the repository reads it (ignoring `publishedAt`, `publishedBy` and unknown fields), stops the seed: versions are immutable, so add a new one to the seed. The current pointer only moves forward. |

Seed data uses fixed timestamps, never the clock.

**Modules in this issue**

- **Auth users** with fixed uids, all with `emailVerified: true`, because the guards require it:
  - `seed-admin`: `admin` claim, `roles: []`.
  - `seed-client`, `seed-professional`.
  - `seed-reviewer-1` (Standard), `seed-reviewer-2` to `6` (Senior) and `seed-reviewer-volunteer` (Senior, with an active Volunteer Agreement `{ program: 'pilot', … }`). All seven are active, qualified on `seed-role-data-analyst` and have no conflicts.
  - Why six Seniors: an expanded panel has five Reviewers, and nobody is assigned to the same Job twice, so a panel that loses a Reviewer and then has an Expansion needs six. Without the volunteer, five paid Seniors still cover an Expansion. One Standard Reviewer is enough to test `tier-too-low`.
- **Users docs:** `roles` and, for Reviewers, the `reviewer` map. No `userType`.
  - **Limitation until issue 07:** the legacy login page routes by `userType`, so it sends every seeded user except the admin to `/complete-registration`, where the rules refuse the save. Only that redirect is affected: the role layouts don't check `userType`.
  - **Workaround:** after signing in, open `/client/dashboard`, `/professional/dashboard` or `/reviewer/dashboard` directly.
- **Rubric role id** `seed-role-data-analyst`, the id only. Content arrives with 08 and 09, marked `[DEV PLACEHOLDER]`.
- **Platform settings version 2:** `minJustificationChars` 40, `panelAggregation` total, `tieHandling` break-by-spread. None of `minAssessedQuestions`, `availabilityResponseHours` or `reconfirmationAlertHours`.
- **Pricing Schedules:** version 1 is paid (`waiver: null`). Version 2 is the pilot (`waiver: { program: 'pilot' }`) and is current.
  - Both share one set of prices: Evaluation Fees of $995 Standard and $1,320 Senior, and Reviewer payouts of $155 and $260. They come from the pilot spec and aren't final. If dev should match the final prices later, add new versions instead of editing 1 and 2.
  - The current version must be the highest one, because publishing creates current + 1.
  - The version numbers are exported as named constants. Later seed modules may build paid Jobs from version 1. Approval has no version override: it always freezes the schedule in force.
- **Categories** in their legacy shape, without `schemaVersion`, with fixed ids (`seed-category-…`): Software Engineering, Cybersecurity and Data Science, the assessment framework's labels. This is the only module that may bypass a repository, because categories have none until issue 16, which replaces it.

**Commands**

- `npm run seed:emulator` sets its own variables, so it needs no env file. If the emulators aren't running, it fails quickly with the command to start them.
- `npm run seed` reads only the shell environment, never `.env.local`, so the target is always explicit.
- Both print the target project before the first write. Then they print what was created, repaired and unchanged, and where the password came from.

**Tests**, at two seams (no per-module tests, no fake Auth):

1. The whole seed on the Auth and Firestore emulators.
2. The options parser, as a unit test.

`scripts/seed.ts` is covered by `npm run test:seed`, a step in the `emulator` CI job: it runs `seed:emulator` twice and fails if the second run changes anything.

### Task 7: Notifications

Email only. A **Notification** goes to one User (`CONTEXT.md`); a **Broadcast** is a different thing, rebuilt by issue 15.

**Addressing.** A recipient is always a `UserId`. At send time the adapter looks up the User's verified address in Firebase Auth. Services, controllers and the browser never handle addresses; only the adapter passes one to the provider.

Push is postponed until a feature needs it. Without OneSignal's Identity Verification, any browser that knows a uid can call `login(uid)` and attach its own address, and uids aren't secret (open Jobs carry `clientId`). Because everything goes through the port, push can come back later, through Identity Verification in the adapter and the browser or through Firebase Cloud Messaging, without changing any service.

**Where it lives:** `shared/infra/notifications`, exported as `@sieve/core/infra/notifications`.

- **`Notifier` port:** `notify(notification): Promise<void>`. It throws `NotificationFailedError` when the email isn't sent.
- **The catalogue** is a discriminated union.
  - An entry carries the ids that make it one event, plus any non-personal display data its wording needs (a Job title, say: the adapter can't read features). It never carries the recipient's address or name.
  - Each kind declares `identity(n)`, such as the `decisionId` or the `jobId`. The catalogue doesn't depend on any provider.
  - It starts with `reviewer-admitted` and `reviewer-turned-down`, both `{ kind, to, decisionId }`. Each feature issue adds its own. It stays central in `shared/`; revisit that past roughly 15 entries.
- **The renderer** is a tagged `html` template that escapes every value it inserts. `displayName` is chosen by the user, and later entries carry Job titles, so plain interpolation would let a user put links in an email Sieve sends.
  - It's plain TypeScript, not React Email, to keep React out of core.
  - It never reads the clock: the footer is "© Sieve Scientific Inc." with no year.
  - Every email keeps the current header image (`{APP_URL}/header.png`) and layout. Links are absolute, built from `APP_URL`.
- **`RecipientDirectory` port:** `find(uid) → { address, verified, displayName? } | undefined`.
  - The Firebase version reads `getUser(uid)` once, fresh, for the address, the verified flag and the name, so a User who has just verified isn't refused.
  - `auth/user-not-found` gives `undefined`. Any other failure is `unavailable`.
  - Issue 15 reuses it.
- **`NotificationFailedError { kind, reason, retryable }`:**

  | `reason` | When | Retryable |
  |---|---|---|
  | `unavailable` | Network error, timeout, 5xx, 429, or an Auth lookup failure | yes |
  | `rejected` | Another 4xx | no |
  | `not-delivered` | A 200 with an empty `id` (OneSignal's "not sent" answer) | no |
  | `no-address` | No Auth user, or no email on it | no |
  | `unverified-address` | The Auth email isn't verified | no |

  A 200 with an `id` and an `errors` object counts as sent, with a warning logged. `retryable` is the signal the issue 03 outbox needs.

  Disabled accounts are still sent to. Whether a suspended User gets a given Notification is the emitting service's rule. Firebase's own verification email doesn't go through the `Notifier`.
- **OneSignal adapter:**
  - It sends `POST https://api.onesignal.com/notifications?c=email` with `Authorization: Key <ONESIGNAL_API_KEY>`, through `fetch` passed in as a dependency.
  - The body sets `email_to`, `email_subject`, `email_body` and `include_unsubscribed: true`, because Notifications reach Users who opted out of Broadcasts. Broadcasts must never set it.
  - It sends no `email_from_*`, so each app's Email Settings decide the sender. `include_email_tokens` isn't in OneSignal's current docs.
  - **`idempotency_key`** is `uuidv5(kind#identity#to, NAMESPACE)`: a changed title can't cause a second send, and `to` keeps events with several recipients apart. OneSignal keeps keys for 30 days, so a retry is safe.
  - **Timeout:** an option, default 10 s. `afterCommit` callbacks are awaited before `run` resolves, so the timeout adds to the request. It fits the 300 s that ADR-0008 records for Vercel. It depends on issue 07's duration check: if the limit turns out tight, drop it to about 5 s.
  - `uuid` (`^11.0.5`, the root's range) is added to `@sieve/core`. `@onesignal/node-onesignal` is removed.
- **Log adapter:** logs the kind, uid, subject and link, never the address or the HTML. It never reports a delivery failure; a bug (in rendering, say) still rejects, so it fails loudly on the emulators before it reaches OneSignal.
- **`FakeNotifier`** in `test-support` records sends and can be set to fail.
- **`createNotifier(config.notifier, { directory, fetch, logger })`** picks the adapter. `src/server/notifier.ts` builds the app's.
- Services call `notify` only from `tx.afterCommit`. Guaranteed delivery moves to the issue 03 outbox. **The one exception** is the admission emails below: they call `notify` outside a transaction until issue 07's Reviewer Admission command moves the call into `afterCommit`.

**Config** (`shared/infra/config`):

- `NOTIFIER=log|onesignal`. The emulators always use `log`, and `onesignal` is refused on them and on `sieve-solutions`, the legacy project whose Auth holds real users. `onesignal` is allowed only on `sieve-dev` and `sieve-prod`. Dev defaults to `log`, and prod requires `onesignal`.
- With `onesignal`, `ONESIGNAL_APP_ID`, `ONESIGNAL_API_KEY` and `APP_URL` are required. `APP_URL` is an absolute URL, `https://` in prod. Missing variables are reported together.
- `NEXT_PUBLIC_ONESIGNAL_APP_ID` becomes the server-only `ONESIGNAL_APP_ID`. `ONESIGNAL_ORGANIZATION_API_KEY` and `NEXT_PUBLIC_APP_URL` are dropped.

**Reviewer Admission emails** (`CONTEXT.md`). This is the only send that's moved, not deleted.

- **`decideReviewerAdmission({ notifier, ids, logger }, { uid, decision: 'admitted' | 'turned-down' }, actor)`** in `features/users/services/reviewer-admission.ts`, exported through the feature's `index.ts`.
  - It throws `ActorNotAllowedError` unless the actor is an admin, as `publishSettings` does.
  - It takes a `decisionId` from `IdGenerator`.
  - It writes one audit log line per send, `{ adminUid, targetUid, kind, decisionId }`, with no address or name.
  - It returns `{ email: 'sent' }`, `{ email: 'not-sent', reason }` for a non-retryable failure, or `{ email: 'unknown' }` for a retryable one, because a timeout doesn't mean nothing was sent. Any other error is thrown as it is.
  - Issue 07 extends this same function, adding the transaction and moving `notify` into `afterCommit`, so the page and the action don't change.
- `src/app/actions/users.ts` (ADR-0005: `src/app/actions/<feature>.ts`) exports `decideReviewerAdmission`, a thin `action({ auth: requireAdmin, … })` from `src/server/controller.ts`. It has the service's name, so issue 07 doesn't rename it.
- **The admin users page** keeps its legacy Firestore write, and calls the action only after that write succeeds. That reverses today's order for a rejection, which sends before `deleteDoc`. It turns each result into plain words: "admitted, but the email wasn't sent (no verified address)", "the email may not have been sent", and so on.
- **Wording.** "Hello {name}," falls back to "Hello," when there's no name. Every email ends "{closing},<br />The Sieve Team": "Best regards" unless the kind says otherwise. Never "application", "approve" or "accepted" (`CONTEXT.md`): Professionals who are also Reviewers get emails about their Applications.
  - **`reviewer-admitted`:** subject "You're now a Sieve Reviewer". Body: "Hello {name}, you've been admitted as a Sieve Reviewer. Sieve invites Reviewers to panels that match their qualifications, and we'll email you when you're invited. Until then there's nothing you need to do." Button "Open your dashboard" → `{APP_URL}/reviewer/dashboard`. Never "accepted": that word belongs to Review Acceptance (D10), which decides pay. Never "find jobs": panels are invite-only (D8).
  - **`reviewer-turned-down`:** subject "An update on your request to become a Sieve Reviewer". Body: today's rejection text in the glossary's words: "Thank you for your interest in becoming a Reviewer on the Sieve platform." / "After careful consideration, we regret to inform you that we are unable to admit you as a Reviewer at this time. Our selection process is highly competitive as we strive to maintain a community of Reviewers with specific and varied experience." / "We appreciate the time you took and encourage you to continue building your skills and professional experience. You're welcome to try again in the future." / "We wish you the best in your professional endeavors." Closing "Sincerely". No link.

**Delete** (each with its entries in `eslint/legacy-client-data-sdk-files.mjs`):

- **Open endpoints:** `src/lib/email.ts`, `src/lib/notification-service.ts` and `src/app/api/send-email/`. Anyone could call them and send Sieve email to any address.
- **Welcome and "application received" emails** (signup, complete-registration, reviewer onboarding). The pages write legacy users docs, so `getPrincipal()` can't identify the caller (task 3), and task 5 rules out a legacy identity helper. Issue 07 brings them back.
- **Browser OneSignal:**
  - `components/providers/onesignal-provider.tsx` and its wrapper in `layout.tsx`
  - `public/OneSignalSDKWorker.js`
  - the `login`, `addEmail` and `addTag` calls in login, signup and complete-registration
- **Admin broadcast:** the email-marketing page, `actions/onesignal.ts` and its nav link (`admin-shell.tsx`).
  - Its filters never match the stored values (`clients` against `client`, `active` against `Active`), and `[[User]]` is never filled in.
  - It reads `userType`, takes addresses from the users doc, sends one call per user, and has a promotional template with no unsubscribe.
  - Issue 15 rebuilds it.
- **The contact form and its handler.** The page shows `info@sievescientific.com` as text, with an "Open in mail app" `mailto:` button and a copy button for visitors without a mail app, beside the existing WhatsApp details. The "Help us respond quickly" card stops mentioning an inquiry type. No public form remains, so every Notification goes to a User.
- **`components/request-demo-dialog.tsx` and `actions/request-demo.ts`.** Nothing renders the dialog, and the action only logged the request and always reported success. A demo flow, if wanted, is its own issue. No demo link is added.
- **`docs/email_templates.md`** (OneSignal dashboard templates nothing uses).

Leave the `notificationSettings` switches on the settings pages: they do nothing, and issue 07 doesn't rebuild them.

**README:** drop "and push" (lines 27 and 66). List `NOTIFIER`, `ONESIGNAL_APP_ID`, `ONESIGNAL_API_KEY` and `APP_URL`, with `NOTIFIER=log` and `APP_URL=http://localhost:9002` locally.

**Tests:**

1. **Catalogue and renderer**, independent of the provider:
   - `<script>` and `"` are escaped in every kind and in `displayName`
   - the "Hello," fallback
   - the same output twice (no clock)
   - the identity key: the same for the same entry, different when `decisionId` or `to` changes, unchanged when only display text changes, and a valid UUID
2. **Notifier contract** (`test-support/notifier.contract.ts`): run against the log adapter, `FakeNotifier`, and OneSignal over a fake `fetch`, each from its own test file. The log adapter never logs the address or HTML.
3. **OneSignal adapter**, over a fake `RecipientDirectory` and a fake `fetch`:
   - the request carries the address, `include_unsubscribed`, the key and the rendered email
   - `no-address`, `unverified-address`, `rejected`, `unavailable` (5xx, 429, network) and `not-delivered`, each with the right `retryable`
   - a timeout in milliseconds, with a `fetch` that never resolves
   - a 200 with errors logs a warning
4. **Firebase `RecipientDirectory`** on the Auth emulator:
   - a verified user, a missing user, no email, and unverified
   - plus one unit test with a stub Auth that throws a non-`user-not-found` error → `unavailable`
5. **Config:**
   - `onesignal` is refused on the emulators and on `sieve-solutions`, and prod refuses `log`
   - missing variables are reported together
   - prod requires `https`
6. **`decideReviewerAdmission`**, over the fake notifier:
   - sent, not-sent and unknown
   - a non-admin gets `ActorNotAllowedError` and nothing is sent
   - `decisionId` comes from the fake `IdGenerator`
   - one audit line, without address or name
   - an unexpected error is thrown, not mapped

The Next glue, pages and deletions are covered by `tsc`, lint, `next build` and a browser run on the emulators with the log adapter.

### Task 8: Environments and CI deploys (needs the human steps)

- Wire the dev and prod projects, the Vercel env vars per environment, and the `dev` branch.
- Document the variables per environment and the deploy flow in `docs/environments.md`. Include the Firebase CLI rules:
  - Always pass `--project`. `.firebaserc` has no default on purpose (task 5).
  - Don't run `firebase use`: it saves a project that later bare deploys use silently.
  - Prod rules and indexes are deployed only by CI. Nothing is ever deployed to `sieve-solutions`.

  Also include how to seed `sieve-dev` (task 6): the variables and credential `npm run seed` needs, a private `SEED_PASSWORD` of at least 12 characters, and how to change it later (delete the account and rerun). If the real dev project ID differs, correct `DEV_PROJECT_ID`.
- **Rules deploy:** a job in the same workflow as `backend-core`, with `needs: [backend-core]` and Workload Identity Federation auth. It deploys `firestore.rules`, `storage.rules` and `firestore.indexes.json` to `sieve-dev` on push to `dev`, and to `sieve-prod` on push to `main`. Red CI never deploys rules. Vercel production deploys move behind CI in issue 04 (ADR-0008).
- **Manual smoke check in dev:** sign in on the `dev` deployment, then confirm that a controller resolves the Principal from the real `__Host-session` cookie and rejects a request without one.
  Also try what task 4 didn't cover in a browser: signup with email and with Google, Google sign-in, and logout from the client, professional and reviewer pages. Task 5's rules affect the same pages, so check them once, here, before merging to `main`.
- **Notifications:**
  - Add the two real OneSignal app IDs to the environment identity assertion, so dev can't send through the prod app.
  - The dev app sends from its own subdomain, so dev traffic can't push prod mail into spam.
  - Seed `sieve-dev` with deliverable addresses (`SEED_EMAIL_TEMPLATE=ops+{id}@<team inbox domain>`), because `{id}@sieve.test` never delivers, and repeated failures hurt the sending domain's reputation.
  - Set `NOTIFIER=onesignal`, `ONESIGNAL_APP_ID`, `ONESIGNAL_API_KEY` and `APP_URL` per environment, and list them in `docs/environments.md`.
- **Email smoke check in dev:** admit a seeded Reviewer and confirm the real email arrives at the plus-addressed inbox. That confirms the endpoint, the `Key` header, and `email_to` together with `include_unsubscribed`, which no automated test touches. The header image may be broken if Vercel deployment protection blocks `{APP_URL}/header.png`; that's accepted in dev only.
- **Index check in dev:** the emulator doesn't enforce composite indexes. Once the indexes have finished building in `sieve-dev`, open each page that uses one (the task 5 index table) and look for "requires an index" errors.

## Acceptance criteria

- [ ] **Session.** `createSession` mints the 7-day `__Host-session` cookie from a fresh ID token, and refuses stale (`auth_time` > 5 min), invalid and revoked tokens. `destroySession` revokes and clears. A controller resolves the Principal from a real dev-environment cookie and returns `unauthenticated` without one. Covered by the task 8 manual check plus an emulator contract test: sign in, `createSession`, verify, revoke, verify gives `unauthenticated`. A second emulator test covers the admin claim.
- [ ] **Guards and controllers.**
  - `requireRole` and `requireAdmin` return an Actor or throw (`forbidden`, `email-unverified`); `requireUser` is identity-only.
  - A missing users doc gives `roles: []`. Admin comes from the claim only.
  - Verifying an email takes effect on the next request, without a new session.
  - The admin layout is gated on the server, and the hardcoded admin email is deleted.
  - `action()` and `query()` return the `ActionResult` contract, with `internal` errors carrying a log `ref`.
- [ ] **Unit of work.** Writes are staged. `ReadAfterStagedWriteError` and `DuplicateStagedWriteError` are enforced. `afterCommit` runs only for the committed attempt, and its failures are logged, not thrown. The same contract suite passes on the fake and on the emulator.
- [ ] **Repositories.** Users, platform settings and Pricing Schedule follow ADR-0006, including a `CorruptDocumentError` test and `schemaVersion` on every document. Publishing settings version N+1 and moving the current pointer is one atomic unit of work. Each repository's contract suite passes on the fake and on the emulator.
- [ ] **Rules.**
  - `firestore.rules`, `storage.rules` and `firestore.indexes.json` are in git and referenced from `firebase.json`. `.firebaserc` has no default project.
  - Firestore denies everything outside the task 5 table, and Storage denies everything.
  - Each legacy block is marked with the issue that removes it and has at least one allow test. The task 5 deny tests pass.
  - The legacy code listed in 5a is gone. The app builds with no Stripe or PayPal variables set.
  - In the browser run, no remaining page loads forever or logs an unhandled permission error, for any role.
  - CI deploys the rules and indexes to dev and prod only after `backend-core` passes (task 8).
- [ ] **Environments.**
  - `sieve-dev` and `sieve-prod` exist.
  - Config fails fast, and the `SIEVE_ENV` identity assertion blocks a mismatched project or Stripe key.
  - Vercel deploys `main` against prod and Preview (including `dev`) against dev.
  - App Hosting config is removed.
  - The lint bans on `@vercel/*` and on client data SDKs (outside the legacy list) are active.
  - `docs/environments.md` exists.
- [ ] **Seed.**
  - Modular and idempotent: a second run, checked on the emulator, changes nothing and raises no errors.
  - Seeds the users listed in task 6, settings version 2, both Pricing Schedules and the legacy categories.
  - Runs only on `demo-sieve` and `sieve-dev`. Any other project, including `sieve-solutions` and `sieve-prod`, is refused with nothing written.
  - CI runs `seed:emulator` twice, and fails if the second run changes anything.
- [ ] **Harness.** `npm run test:emulator` boots the Auth, Firestore and Storage emulators under `demo-sieve` and passes, locally and in the `backend-core` CI workflow.
- [ ] **Notifications.**
  - `Notifier` port with a typed catalogue, an escaping renderer and `NotificationFailedError`; OneSignal adapter (email only, verified address from Firebase Auth at send time, idempotency key); log adapter; fake; and a contract test on all three.
  - `NOTIFIER` refuses `onesignal` on the emulators and `sieve-solutions`, and prod refuses `log`.
  - Reviewer Admission emails go through `decideReviewerAdmission`, and the admin page reports when an email wasn't sent.
  - No browser OneSignal code is left.
  - No endpoint lets an unidentified caller send email, and no public form sends any.
  - In dev, a real admission email arrives (task 8).

## Not in this issue

- **Sample Job seed** → issue 06, which owns the Job repository.
- **Signed-URL upload helper** → issue 07.
- **Moving the legacy `userType` readers to `roles`** and the **role-selection action** → issue 07.
- **Every other repository** → the feature issue that owns its collection.
- **Reliable notification delivery** → the issue 03 outbox.
- **Push notifications** → whichever feature first needs them (task 7).
- **Broadcasts** → issue 15. **Welcome and "admission requested" emails** → issue 07.
- **Vercel production deploys behind CI** → issue 04.
- **The scheduled sweep that replaces the deleted Vercel cron** → issue 11.
- **Removing the legacy rules blocks** → the issues named in task 5. The last ones, and the client SDK itself → issue 28.

## Blocked by

None for tasks 1–7. Task 8 needs the human steps above.

## Comments

- 2026-09-29 — Domain-core grilling session: Layout changed (ADR-0005): backend code lives in `packages/core` (feature-first; services/repositories next to each feature's pure `domain/`), shared infra in `packages/core/src/shared/infra`. Tooling (tsconfigs, ESLint, Vitest, Stryker, lefthook, CI) is already delivered by issue 01 task 01 — this issue adds the emulator harness on top. This issue builds the repository *primitive* plus the repositories it needs itself (users, platform settings, Pricing Schedule); every other repository is built by the feature issue that owns its collection, persisting the issue 01 domain models as amended by A12–A15 (Job — 12 states; Application — 8 states, no reconfirmation state since D32; ReviewAssignment; Review and Evidence Package — append-only, D29; IntakeQueueEntry; ScreeningSession; Transaction; Posting; PanelDecision; Hire Outcome). Cached wallet balances only for user accounts (ADR-0004). See `.scratch/backend-rewrite/domain-core-decisions.md` and the domain-core spec.
- 2026-10-08 — Free pilot (D26, PRD A11): the seed writes the Pricing Schedule with the pilot Fee Waiver (`waiver: { program: 'pilot' }`) and the per-reviewer payouts (spec: $155 Standard / $260 Senior, final values TBD); a second paid schedule version (`waiver: null`) is seeded for dev/golden-path use only.
- 2026-10-31 — Stakeholder changes (PRD A12–A15, issues 19–26): seed platform settings **version 2** (`minJustificationChars` 40, `panelAggregation` total, `tieHandling` break-by-spread; no `minAssessedQuestions`, `availabilityResponseHours`, `reconfirmationAlertHours`) and one Reviewer with an active **Volunteer Agreement** (`program: 'pilot'`) beside the paid ones.
- 2026-11-14 — Infra grilling session (in progress; the issue text is rewritten when it concludes). Decided so far: server-owned session (ADR-0007, PRD A16) with a transition that ends at issue 28; repositories map with pure functions and parse on read (ADR-0006); Vercel Pro, portable by rule (ADR-0008, A17). **Deploy safety without branch protection** (GitHub Free, private repo): the GitHub Action that deploys `firestore.rules`, `storage.rules` and `firestore.indexes.json` (to `sieve-dev` on push to `dev`, to `sieve-prod` on push to `main`) is a job in the same workflow as `backend-core` with `needs: [backend-core]`, so red CI never deploys rules. Vercel production deploys move behind CI in issue 04.
- 2026-11-15 — Infra grilling session concluded (Q1–Q32); issue text rewritten from it. Key findings that reshaped the issue:
  - **No session cookie existed.** Auth was entirely client-side (`onAuthStateChanged`; no `verifyIdToken` anywhere), so the original "first spike" was moot. It became the server-owned session (ADR-0007).
  - **Admin was a hardcoded email** checked in the browser; it is replaced by the `admin` claim with a server-side gate.
  - **Users had a single `userType`**; it becomes `roles` plus a legacy mirror, which issue 07 deletes.
  - **Firestore no longer documents a 500-write limit per transaction**; the limit is 10 MiB per request.
  - **Read-before-write across services** is solved by staged writes in `Tx`.
  - **Sample Job seed** moved to issue 06, because only the Job repository's owner can seed through it (ADR-0006).
  - **Live views** moved from `onSnapshot` to React Query over GET route handlers, because server actions run one at a time.
  - **Email verification** is enforced only in the guards: it takes effect on the next request through a `getUser` re-check, and role selection is identity-only.

  The A13/D32 Application machine change (straight to Delivery) affects this issue only through the stored model list above and the seed contents. No reconfirmation state or sweep is persisted.
- 2026-11-30 — Task 2 grilling (Q1–Q12, all recommendations accepted). Task 1 confirmed done (`6b89acf`, all checks green). Decided: the minimal Firestore-only emulator harness moves from task 3 into task 2, so the Firestore `UnitOfWork` is built test-first (JDK 21 installed locally); a backend-neutral, path-addressed `Tx` (`get`, `set`, `create`, `update` of top-level fields, `delete`, `afterCommit`; no queries yet); one shared staging core for both backends; `TxClosedError`, `DocumentAlreadyExistsError` and `DocumentNotFoundError` added beside the two staged-write errors, none of them `DomainError`s; `afterCommit` callbacks awaited in order before `run` resolves, failures logged with the `uowId` and skipped; the fake retries on the SDK's retryable codes and is tested by throwing `{ code: 10 }`; the fake copies data and rejects `undefined`; `test:core` excludes `core-firestore`. "Unit of work" stays out of `CONTEXT.md` (infra, and **Transaction** is a payment-provider term there). Task 2 and task 3 text updated to match.
- 2026-12-02 — Task 3 grilling (Q1–Q15). Task 2 confirmed done (`67a833c`). Decided: **no legacy compatibility**. Legacy users docs, which have no `schemaVersion` or `roles`, parse as `CorruptDocumentError`, and signing in with a legacy account breaking at task 4 is accepted. The `userType` mirror is dropped. `Role` excludes admin (claim only). `User` has a nested `reviewer` map, and `users` comes last in the dependency order. The new versioned collections are `platformSettingsVersions/{N}` with `platformSettings/current`, and `pricingScheduleVersions/{N}` with `pricingSchedules/current`; versions are immutable `create`s carrying `publishedAt` and `publishedBy`. `getCurrent()` returns `undefined`, and the seed writes settings version 2 explicitly. A `DocumentReader` port handles reads outside a transaction. There are no fake repositories: the real ones run on both backends. `fromDoc` checks shape only, and domain validation runs on write. The helpers live in `shared/infra/persistence`. A placeholder deny-all `storage.rules` is added, plus an `emulator` CI job. `publishSettings` uses `assertCommandActor('publish-settings')`. The task 3 and task 6 text is updated to match.
- 2026-12-02 — Task 3 implemented (TDD; seams S1–S6 agreed). Every gate is green: typecheck, lint, format, 1068 tests with 100% domain coverage, Stryker 95.48%, and `test:emulator` (59 tests on Auth, Firestore and Storage). Deviations from the grilling: no placeholder `storage.rules` (the Storage emulator doesn't need one under `demo-sieve`); `publishSettings` throws `ActorNotAllowedError` directly instead of through `assertCommandActor`; mappers are tested through the repository contracts, not on their own. Also added: `idSchema(brand)` in `persistence`, so a stored id the domain refuses is a `CorruptDocumentError` rather than a domain `ValidationError`. A pointer naming a missing version is a `CorruptDocumentError` on the pointer. Package exports: `@sieve/core/users`, `@sieve/core/infra/persistence` and `@sieve/core/infra/settings`; `@sieve/core/jobs` now also exports its repositories. The CI `emulator` job is unverified until the next push.
- 2026-12-07 — Task 4 grilling (Q1–Q17, all recommendations accepted). Task 3 confirmed done (`3e544b3`). Decided: the session, guard and controller logic lives in `@sieve/core`, with thin glue in `src/server`; `verifySession` returns `null` for anonymous and rethrows infrastructure failures; no fallback for legacy users docs, admins included; `invariant-violation` is `internal`, `validation-failed` 400 and `actor-not-allowed` 403, instead of 409 for every `DomainError`; guards check the Role before the email; `auth` is required on every action and query (`'public'` to opt out); the admin console moves to a `(console)` route group with a server gate; `createSession` runs only right after a real sign-in, and a failure signs the client out; removing the admin claim revokes sessions; the four admin-only legacy actions get a guard now. Found while grilling: the legacy server actions don't check their caller, and they write through the unauthenticated client SDK, so the deployed rules are probably open (noted on task 5). `CONTEXT.md` now says a User can act in a Role only with a verified email. No new ADR.
- 2026-12-07 — Task 4 implemented (TDD at the agreed seams). Green: `typecheck:core`, `lint:core`, `format:check:core`, the app's `tsc`, 1137 tests with 100% domain coverage, `test:emulator` (70 tests) and `next build`. Stryker wasn't rerun: no domain code changed. Checked in Chrome on the production build against the emulators: the admin gate (anonymous, forged cookie, non-admin, unverified, admin), the cookie's flags, sign-out and revocation, `set-admin-claim.ts`, and the guard on `sendBroadcastEmail`. Not checked in a browser: signup, Google sign-in, and sign-out from the non-admin pages. Found on the way: logging out of the console could leave a blank page (fixed, see `signOutEverywhere`); and because of the root `loading.tsx`, the gate's redirect arrives inside a streamed 200 response, not as a 307.
- 2026-12-07 — Task 5 grilling (Q1–Q16). Task 4 confirmed done (`06f2903`). The inventory showed that ten server-side legacy files used the client SDK with nobody signed in, so they only worked with rules open to anyone, and that legacy pages and new code share `users/{uid}`, so a free-form write there could grant `roles` the new guards trust. Decided: delete that code instead of porting it or opening the rules (ADR-0002). This closes the legacy pipeline until the feature issues rebuild it. Only owners and admins read `users`, through a field allowlist for writes; the browser never writes money, Applications or Review Assignments; Storage is closed completely; messages, in-app notifications, client star ratings, careers and the legacy settings page are removed. Indexes are in scope, `.firebaserc` loses its default, and each legacy block names the issue that removes it. The task 5 text is the consolidated result. Issues 04–16, 18 and 28, the PRD, ADR-0007 and ADR-0008 are updated to match. No new ADR.
- 2026-12-07 — Task 5 implemented (`08a0cb0` removals, `5376ab1` rules, then one small page fix). Rules written test-first at the two agreed seams.
  - **Checks:** `tsc`, `typecheck:core`, `lint:core`, `format:check:core`, 1142 core tests, `test:emulator` (266 tests) and `next build` with no Stripe or PayPal variables are green. Stryker and domain coverage weren't rerun: no domain code changed. As a check on the deny tests, 30 deliberately weakened versions of `firestore.rules` were run against them, and every one was caught.
  - **Browser run** (Chrome, production build, emulators, outside requests blocked): all 137 page addresses opened as a signed-out visitor, Client, Professional, Reviewer and admin. Nothing loads forever and there are no unhandled permission errors. These flows work: signup by email (Client, Reviewer), login, sign-out from the client, professional and reviewer pages, saving a profile, adding a portfolio link, submitting a reviewer application, creating, editing and closing a draft, and an admin suspending a user, adding a category, editing the privacy policy and deleting a Job.
  - **Found and fixed:** the admin AI reviewer list showed every unvetted Job as "In Progress" with a spinner, although vetting is gone. It now says "Not run".
  - **Expected:** a signed-in legacy account that opens `/admin/*` gets a server error, not a redirect, because its users doc doesn't parse (tasks 3 and 4). It never reaches the console.
  - **Dropped (2026-12-08):** the comparison with the `sieve-solutions` index export. An exported index would be added only if a remaining query needed it, and a second check of those queries found none missing.
  - **Not done:** Google sign-in wasn't tried (task 8 covers it), and the CI `emulator` job hasn't run on these tests yet.
- 2026-12-08 — Task 5 review fixes. The rules limited which fields an owner could write, but not their types, so any signed-in user could stop the admin Users and Jobs lists from loading. The rules now check the types those lists rely on, and both lists tolerate bad or missing values (`stored-values.ts`). Checked in Chrome on the emulators, before and after. Also fixed: the AI reviewer pages' status labels, a crash on the admin Job page when Gemini has no results, leftovers from 5a, and the outdated docs.
- 2026-12-08 — Task 6 grilling (Q1–Q10). Task 5 confirmed done (`3903823`). Decided: the seed lives in `@sieve/core/seed` behind lint boundaries, with a thin script; it runs only on `demo-sieve` and `sieve-dev`, so no longer wherever `SIEVE_ENV=dev`; passwords are set only when an account is created; a rerun repairs what the seed owns, and refuses a changed version; the paid schedule is version 1 and the pilot version 2, because publishing creates current + 1; one Standard and six Senior Reviewers; the categories are the assessment framework's three labels. Issues 06, 07, 15, 16 and 17 have matching notes. No new ADR or glossary term.
- 2026-12-08 — Task 6 implemented (TDD at the two agreed seams; the lint boundaries are covered in `import-bans.test.ts`).
  - **Checks:** `typecheck:core`, the app's `tsc`, `lint:core`, `format:check:core`, 1205 tests in `test:core`, `test:emulator` (313 tests), `test:seed` and 100% domain coverage are green. Stryker and `next build` weren't rerun: no domain or app code changed.
  - **Browser run** (Chrome, dev server, emulators): the admin lands on the console. `seed-client`, `seed-professional`, `seed-reviewer-1` and the volunteer are redirected to `/complete-registration`, and their dashboards open directly without errors. The seeded categories show in the Job wizard and the admin console. The admin Users list shows seeded users as "No name", because their users docs hold no name.
  - **Not done:** the seed hasn't run on `sieve-dev`, which doesn't exist yet (task 8), and the new CI step hasn't run on GitHub.
- 2026-12-12 — Task 7 grilling (Q1–Q16). Task 6 confirmed done (`8b92d2e`). The task 7 text is the consolidated result.
  - **Email only.** Recipients are `UserId`s, and the adapter looks up the verified address in Firebase Auth at send time. All OneSignal code leaves the browser. Push is postponed: without Identity Verification, anyone who knows a uid can claim its messages.
  - **Legacy senders.** The open email endpoints, the contact form, the unused demo dialog, the admin broadcast page and the welcome and "application received" emails are deleted. Only the Reviewer Admission emails are moved, behind `requireAdmin`. Legacy users docs don't parse, so `getPrincipal()` can't identify the other senders' callers.
  - **Behaviour.** `notify()` throws a typed `NotificationFailedError` with `retryable`, for the issue 03 outbox. Unverified addresses are refused. The idempotency key comes from each kind's `identity`. The renderer escapes everything.
  - **Config.** `NOTIFIER=onesignal` is allowed only on `sieve-dev` and `sieve-prod`, and prod requires it.
  - `CONTEXT.md` gains **Reviewer Admission**, **Notification** and **Broadcast**. Issues 07, 09 and 15 and the PRD have matching notes. No new ADR: the port keeps the decision reversible.
  - **Email provider.** `docs/PRODUCTION_READINESS_REVIEW.md:71` recommends a dedicated one. Considered: data residency and a DPA don't separate OneSignal from Resend, and deliverability tooling is the real gap. OneSignal is kept on price, and the port makes switching a one-adapter change.
- 2026-12-12 — Task 7 implemented (TDD at the six agreed seams).
  - **Checks:** the app's `tsc`, `typecheck:core`, `lint:core`, `format:check:core`, 1262 tests in `test:core`, 100% domain coverage, `test:emulator` (315 tests), `test:seed` and `next build` are green. Stryker wasn't rerun: no domain code changed.
  - **HTTP check** on the built app against the emulators: `/api/send-email` (GET and POST) and `/admin/email-marketing` return 404. `/contact` shows the address with the `mailto:` and copy buttons and loads no OneSignal script. Signup, login and complete-registration render.
  - **Not done:** clicking through the admin users page (approve and reject, and the toasts) in a browser. Check it in the task 8 smoke check.
  - **Deviations:**
    - The idempotency key is `idempotencyKey()` in `onesignal-notifier.ts`, tested beside the catalogue. "Unchanged when only display text changes" can't be tested yet, because no kind carries display data. Add that test with the first one that does (issue 09's invitation, say).
    - With `NOTIFIER=log`, `APP_URL` is optional and defaults to `http://localhost:9002`.
    - The Firebase directory throws `RecipientUnavailableError`, which the adapter turns into `unavailable`. Any other error from a directory is thrown as it is.
  - **Lockfile:** npm 11 dropped the `libc` fields, which were restored by hand. `npm ci --dry-run` passes.
- 2026-12-12 — Task 7 review fixes (two-axis review of `3447c44`).
  - **Standards:**
    - The action moved to `src/app/actions/users.ts` (ADR-0005) and is named `decideReviewerAdmission`, like the service.
    - The turned-down email and the admin page use the glossary's words: no "application", "approve" or "accepted".
    - Each Notifier contract runs from its adapter's own test file, and `idempotencyKey` is tested in `onesignal-notifier.test.ts`.
    - `src/server/deps.ts` holds the app's one logger and id generator.
    - `REVIEWER_ADMISSION_DECISIONS` comes from core.
    - The shared test fixtures are `notification-fixtures.ts` and `testConfig`.
    - `NOTIFIERS` and `PROD_PROJECT_ID` are no longer exported.
  - **Spec:**
    - `createNotifier(config.notifier, deps)` is in core and tested.
    - Every email ends with a sign-off from The Sieve Team.
    - The footer is "© Sieve Scientific Inc.".
    - The log adapter's `notify` always returns a promise, so a bug rejects.
  - **Declined or deferred:**
    - No contract for `FakeRecipientDirectory`: it's logic-free, like `FakeClock`.
    - `ReviewerAdmissionDecisionId` waits for issue 07, and the display-data identity test waits for issue 10 (notes on both).
  - **Checks:** `typecheck:core`, the app's `tsc`, `lint:core`, `format:check:core`, 1268 tests in `test:core`, `test:emulator` (315), `test:seed` and `next build` are green. The admin users page still hasn't been clicked through in a browser (task 8 smoke check).
