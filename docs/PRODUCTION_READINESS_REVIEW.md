# Production Readiness Review — Sieve

> **Historical.** This audit describes the legacy code as it was in September 2026. Much of that code has since been removed or replaced, so many of the files named here no longer exist; they can be read in git at `49c34c1`. For the current state, see the [README](../README.md) and the [PRD](../.scratch/backend-rewrite/PRD.md).

Comprehensive codebase audit identifying issues that block production readiness, ordered by severity.

---

## 🔴 Critical (blockers — exploitable today)

### 1. Zero server-side authentication or authorization

The single biggest problem. **Every security boundary is enforced client-side only.**

- All server actions take `userId` as a plain parameter supplied by the caller (`src/app/actions/*.ts`). Nothing verifies that the caller's Firebase session belongs to that `userId`. Any logged-in user can pass any other user's UID. Examples:
  - `respondToOffer({ jobId, applicationId, accept, userId })` in `src/app/actions/jobs.ts` — a client can accept/decline offers *as* any professional (the `appData.userId !== userId` check is meaningless since `userId` is attacker-controlled).
  - `submitReview({ ..., reviewerId, ... })` in `src/app/actions/reviews.ts` — anyone can submit reviews as any reviewer, fabricating review panels that feed the OCCC/shortlist pipeline.
  - `createStripePayout(userId, amount)` / `createStripeAccountLink(userId, ...)` in `src/app/actions/stripe.ts` — no check that the caller is the user.
  - `vettingFlow({ jobId })`, `processReviews({ jobId })`, `calculateOccc` in `src/ai/flows/*` are all `'use server'` — i.e. **public HTTP endpoints**. Anyone can trigger expensive multi-model AI runs on any job (direct cost-amplification / DoS vector) and re-run the shortlisting pipeline.
- There is **no `middleware.ts`**, no server component gating, no `verifyIdToken` calls anywhere. The admin "protection" is a hardcoded email string comparison in a client bundle (`ADMIN_EMAIL = "admin@sievescientific.com"` in `src/app/admin/layout.tsx`, `src/app/admin/login/page.tsx`, `src/app/signup/page.tsx`). Anyone can read the admin email from the JS bundle, and anyone can bypass the layout entirely (SSR pages, direct data access, server actions).
- Role-based access must be derived from a **trusted field in the `users` document** (set by the server on signup/upgrade, checked server-side in every action) — the email-string-matching approach is not authorization.

**Fix:** add a single `requireAuth()`/`requireRole()` server helper using `adminAuth.verifyIdToken` (or Firebase session cookies / custom claims); store `role`/`userType` in the `users` doc; check it server-side in every action.

### 2. No Firebase security rules in the repository — and server code uses the *client* SDK

- There are **no `firestore.rules`, `storage.rules`, or `database.rules.json` files anywhere** in the repo, and `firebase.json` only configures App Hosting. Rules are therefore either (a) open/test-mode — in which case *all* data (users with emails/phones/CVs, wallet balances, test answer keys, private messages, WebRTC signaling) is publicly readable/writable — or (b) managed out-of-band and invisible to the codebase. Either way this is disqualifying for production: rules must be version-controlled, reviewed, and deployed with the app.
- Worse: **all server-side data access (server actions, cron tasks, AI flows) uses the browser SDK** (`db` from `src/lib/firebase.ts`) instead of `firebase-admin`. On the server, `getAuth(app)` has no session, so every server-side write runs *unauthenticated*. This means:
  - The app only works if rules are open (→ everything public), or it doesn't work at all.
  - You cannot write rules that both allow your server flows and protect client data — a classic misarchitecture.
- `src/lib/firebase-admin.ts` compounds this with `adminDb = {} as admin.firestore.Firestore` "placeholder" fallbacks — silent no-ops instead of failing fast. The `onesignal.ts` action even papers over it with `typeof adminDb.collection !== 'function'` checks.
- There is also no `firestore.indexes.json`. Multiple queries use composite conditions + `orderBy` (e.g. `src/app/client/post-job/success/page.tsx` — `where` + `where` + `orderBy('createdAt')`) that will **fail in production** without pre-created composite indexes.

**Fix:** split into `src/lib/firebase/client.ts` (browser only) and `src/lib/firebase/server.ts` (Admin SDK, initialized once, fails fast). Route all server actions/cron/AI flows through the Admin SDK. Ship `firestore.rules` + `storage.rules` + `firestore.indexes.json` in the repo with `fire deploy` in CI.

### 3. Payments are client-authorized (revenue-critical)

- **No Stripe webhook.** The commitment fee "payment" is completed in the browser: `src/app/client/post-job/success/page.tsx` literally comments *"This is a simulation... This is not robust for production."* It then guesses "the most recent job with status pending_payment for this user" and marks it `open` + records a transaction. A user who opens the success URL (or a user with two pending jobs) can activate a job **without paying**, and transaction records are fabricated client-side.
- `createStripeCheckoutSession` trusts a client-supplied `amount` and `jobId` without verifying the job belongs to the caller or that `amount` matches the job's committed fee.
- `captureOrder(orderId)` (PayPal action) accepts any order ID with no ownership check.
- `withdrawFunds` has a **race condition**: balance is read → transfer created → balance decremented in a later batch. Concurrent withdrawals can drive the wallet negative. It must be a Firestore transaction (or decrement-then-transfer with compensation), and the transfer must be recorded *before* crediting.
- `createStripePayout` itself never checks the wallet balance at all — it is only guarded by the (racy) check in `withdrawFunds`.
- `src/lib/paypal.ts` hardcodes `SandboxEnvironment` — PayPal can never work in production.

**Fix:** server-side Stripe Checkout with server-computed amounts; `POST /api/stripe/webhook` (signature-verified) that flips job status and writes the transaction; PayPal production environment + webhook; Firestore transactions for all wallet mutations.

### 4. Unauthenticated public API routes

- `src/app/api/cron/route.ts` — **no auth header check**. A public URL that executes platform-wide mutations (kicking reviewers, re-notifying, auto-shortlisting jobs). Must be protected with a shared secret header (Vercel Cron can't add custom headers — prefer Cloud Tasks/Cloud Scheduler hitting a Cloud Run service, or at minimum an `Authorization` token check).
- `src/app/api/test-admin/route.ts` — a debug endpoint that reads the `users` collection and reports Admin SDK state, publicly exposed. Delete it.
- `src/app/api/send-email/route.ts` — **publicly callable email sender**: anyone can POST `{to, template, data}` and make your OneSignal account email arbitrary addresses with arbitrary interpolated HTML. This is a spam/phishing amplifier under your domain, and the templates interpolate `data.*` unescaped (HTML injection into email). All email sending must move into server actions with auth + validation.

---

## 🟠 High severity

### 5. Data-integrity holes in the core hiring workflow

- **Unlimited test attempts / duplicate applications:** `submitTest` (`src/app/actions/applications.ts`) has no duplicate-application check, no attempt limit, and no rate limit. `testSessions` keyed `${userId}_${jobId}` are only deleted on submit and never expire — a candidate can spam applications, and the `=== 5` / `>= minApplicantsForReview` thresholds that drive reviewer notification and job status can be gamed by a single user.
- `initializeTest` costs an AI call per invocation with no rate limit → free LLM DoS.
- `submitReview` uses `arrayUnion(reviewData)` — a reviewer can submit arbitrarily many reviews of different values (arrayUnion only dedupes identical objects), and `isUserFinishedWithJob` logic counts "any review by this reviewer," so one junk review per application marks the batch complete. Review counts and averages are directly manipulable, which corrupts the OCCC/shortlist decisions — the core value proposition of the product.
- `settings/global` (fees, thresholds) is read by any client and writable depending on rules — business-critical config must be server-only.
- No input validation anywhere except `src/app/actions/request-demo.ts` (Zod). Everything else trusts client input (`amount`, `overallScore`, `ratings`, `feedback`).

### 6. PII / privacy exposure

- The admin dashboard does `getDocs(collection(db, 'users'))` **in the browser** — full user PII (emails, phones, CVs) shipped to the admin's client. Even with a proper admin login, server-side aggregation queries belong in server components/actions.
- `src/lib/email.ts` and `src/lib/notification-service.ts` `console.log` full OneSignal payloads (including recipient emails) and log Stripe/DB errors with internal messages, which are then re-thrown to the client (`throw new Error(error.message)` throughout `stripe.ts`, `reviews.ts`). Internal error text (Firestore/Stripe messages) leaks to end users.
- WebRTC signaling (offers/answers/SDP) is stored in Firestore `calls` docs, readable by any client under the current setup. Message previews are stored in conversation docs. If rules are open, private messages and call signals are enumerable.
- Email templates build HTML by string interpolation of user data (`data.name`, broadcast `body`) — injection into sent email.
- OneSignal used as a *transactional email* provider for a hiring platform with CVs and payments is a compliance red flag (DPA, data residency, no deliverability controls); consider a proper ESP (e.g. Resend/Postmark/SES).

### 7. Auth weaknesses

- Signup/login have no rate limiting, no captcha, no account-enumeration protection; email verification is not enforced server-side before full access.
- Admin identity = one hardcoded email. There is no admin role field, no MFA, no audit logging of admin actions (the admin panel mutates users/jobs/payments with zero audit trail).
- Firebase Auth config is minimal: custom claims unused (custom claims would let rules enforce `userType`/`role` properly — the standard Firebase pattern for role-based rules).

---

## 🟡 Architecture & Firebase standards

### 8. Dual, conflicting deployment targets

The repo is wired for **both** Vercel (`vercel.json` with crons, CORS to `sievee.vercel.app`) and Firebase App Hosting (`firebase.json`, `apphosting.yaml`, `cors.json`). Vercel Cron is the only cron implementation; on App Hosting it silently does not exist, and `apphosting.yaml` ignores a `functions/` directory that doesn't exist. Pick one (for this stack: App Hosting + Cloud Scheduler/Cloud Tasks, or Vercel end-to-end) and remove the other's config. Cron jobs that mutate data should live in a callable function/task, not a public web route.

### 9. Mixed SDK usage in wrong places

- Browser SDK imported into server actions and cron (see #2).
- `firebase-admin` in `serverExternalPackages` (correct), but also `firebase` client SDK listed there — the client SDK is being bundled server-side.
- `src/ai/genkit.ts` does `fs.existsSync(process.cwd()...)` at module scope and mutates `process.env.GENKIT_ENV` — module-level side effects that break bundling/predicability; GENKIT_ENV handling should come from the environment, not runtime detection.
- Genkit is initialized with `googleai/gemini-1.5-flash` as default model — a retired model tier; pin explicit current models.
- `runtimes/*.json` (Genkit reflection artifacts) are **committed to the repo** — they should be gitignored (like `.genkit/`).

### 10. Fake "multi-model" AI review

`src/ai/reviewers/cohere-reviewer.ts`, `deepseek-reviewer.ts`, `mistral-reviewer.ts` say *"Using Gemini API key for simulation"* — the advertised multi-AI consensus is actually one model called several times. On a platform whose trust model is "objective, multi-reviewer AI vetting," this is a material honesty problem (legally and reputationally) as well as a cost/dependency mess. Either integrate the real providers or remove the claim from product/docs.

### 11. Code organization problems

- `'use server'` files inside `src/lib/` (`email.ts`, `notification-service.ts`) imported from client components — conflates "email service library" with "public endpoint." Library code should be plain functions; expose narrow, authed server actions on top.
- Duplicated OCCC implementations: `ssm/ssm/` (a full nested npm package), `src/lib/occc_js/`, plus `benchmarks/` and `scripts/` — three copies of the statistical engine. The prod path and the tested path may have drifted. Consolidate to one package with tests.
- `ssm/ssm/` double-nesting, `package.json` name still `"nextn"`, `patch-package` in `postinstall` with no `patches/` directory, `import-in-the-middle` / `require-in-the-middle` in dependencies with zero usages, all five `@ai-sdk/*` providers installed but unused.
- `scripts/verify-occc-workflow.ts` scans `process.cwd()` for a `sieve-solutions-firebase-adminsdk-*.json` **service account file dropped in the repo root** — an ops hazard (credentials on disk in the working directory); should be Secret Manager / env only.
- No CI/CD (no `.github/workflows`), no Dockerfile, no preview-env story. Tests are 4 Playwright specs against `localhost:9002` plus some vitest in the ssm package; there are **no unit tests for the auth, payments, review, or OCCC production paths** — exactly the code that is currently broken.

### 12. Minor but real

- `src/app/messages/page.tsx` is a 1,155-line single component doing presence, typing, messaging, WebRTC, and notifications — unmaintainable; split into hooks/modules.
- Stripe `apiVersion: '2025-02-24.acacia' as any` — the `as any` hides a version-mismatch with the SDK; pin a real supported version.
- `X-Frame-Options: SAMEORIGIN` will break embedded Stripe elements if used in iframes — move to CSP `frame-ancestors`.
- CORS `cors.json` allows all methods to the whole app from the Vercel origin — review scope.
- `console.error` with PII in multiple places; no structured logging (App Hosting gives you Cloud Logging — use it, and redact).
- Idempotency: `uuidv4()` per call for Stripe idempotency keys means retries from the client create duplicate checkout sessions; derive keys from `(userId, jobId)` and persist them.

---

## ✅ Things that are decent

- Next.js App Router + TypeScript + Zod (partially) + shadcn/tailwind — sane baseline.
- Server-side storage of test answer keys and server-side score calculation (`initializeTest`/`submitTest`) is the right idea.
- Double-blind review concept with PII sanitization flows is well-motivated (though sanitization quality is untested).
- Security headers, HSTS, `serverExternalPackages`, vitest for the stats package, Playwright e2e scaffolding.
- `.env*` gitignored; no committed secrets found in git-tracked files (the service-account *lookup* pattern is the risk, not a leaked key — verify Firebase Console history that no old keys were ever committed).

---

## Suggested refactoring order

1. **Identity & auth (week 1):** middleware + a single `requireAuth()`/`requireRole()` server helper using `adminAuth.verifyIdToken` (or Firestore session claims); store `role`/`userType` in the `users` doc; custom claims for role; delete `test-admin`; gate cron and send-email behind secrets or move to functions/tasks.
2. **Data access split (week 1–2):** `firebase/client.ts` vs `firebase/server.ts` (Admin SDK, fail-fast); migrate all server actions, AI flows, and cron to Admin SDK; write `firestore.rules` (deny by default, `request.auth.uid == resource.data.userId` patterns, role checks via custom claims), `storage.rules`, `firestore.indexes.json`; add a rule-test suite (e.g. `firebase-emulator` + jest).
3. **Payments (week 2–3):** Stripe webhook (signature-verified) as the single source of truth for job activation and transactions; server-computed amounts; PayPal prod + webhooks; Firestore transactions for wallet; delete the "simulation" success page logic.
4. **Workflow integrity (week 3):** dedupe/rate-limit applications and tests; enforce one review per reviewer per application; cap attempts; validate all inputs with Zod; expire test sessions.
5. **AI layer (week 3–4):** real providers or honest positioning; pin models; move flow triggers to server-internal functions (not public actions); add cost guards/rate limits.
6. **Ops (ongoing):** pick one deployment target (recommend Firebase App Hosting + Cloud Scheduler, or all-Vercel); CI with lint/typecheck/test + rules check; remove dead deps/`patch-package`/`runtimes/`; consolidate OCCC into one tested package; split `messages/page.tsx`; structured, redacted logging; admin audit log.
