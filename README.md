# Sieve

Sieve is a merit-based evaluation platform. A Client posts a Job, Professionals apply and are screened, and a panel of Reviewers scores their Applications without knowing who they are. Sieve checks how closely the Reviewers agree, then delivers a ranked Shortlist to the Client.

The words used here have exact meanings. See [CONTEXT.md](CONTEXT.md).

## Status: backend being rebuilt

The old backend needed an open database, so it was removed in December 2026. Its replacement is being built in `packages/core`, one issue at a time.

| Works now | Not available yet |
|---|---|
| Signing up and signing in | Publishing a Job, and paying for one |
| Editing profiles | Applying to a Job, and Screening |
| Creating and editing draft Jobs | Reviewer invitations and Reviews |
| The admin console, in part | Shortlists and Delivery |
| | Reviewer payouts |

[Issue 02](.scratch/backend-rewrite/issues/02-infra-foundation.md) lists everything that was removed and which issue brings it back.

## Technology

- Next.js 15 (App Router), React and TypeScript
- Tailwind CSS and shadcn/ui
- Firebase Authentication, Firestore and Cloud Storage
- Genkit with Gemini, for reading CVs and cover letters and for drafting and anonymizing profile text
- OneSignal, for email notifications
- Vitest, Stryker and the Firebase emulators, for testing

## Where things are

| Path | What it holds |
|---|---|
| `src/app` | Pages and routes |
| `src/server` | Connects the app to `packages/core`: sessions, guards and controllers |
| `src/ai` | Genkit flows |
| `packages/core` | The new backend: business rules, repositories and infrastructure |
| `packages/occc` | The statistics that measure how closely Reviewers agree |
| `firestore.rules`, `storage.rules` | Who can read and write what |

## Run it locally

You need Node 22 or later, and Java 21 for the Firebase emulators.

1. Install the packages and the git hooks:

   ```bash
   npm install
   npx lefthook install
   ```

2. Create `.env.local`. These values use the emulators, so they need no real Firebase project:

   ```bash
   SIEVE_ENV=dev
   FIREBASE_PROJECT_ID=demo-sieve
   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
   FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-sieve
   NEXT_PUBLIC_FIREBASE_API_KEY=demo-key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-sieve.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_APP_ID=demo-app
   NOTIFIER=log
   APP_URL=http://localhost:9002
   ```

   The AI features also need `GOOGLE_GENERATIVE_AI_API_KEY`. Without it, those features fail.

   With `NOTIFIER=log` (the default in dev), emails aren't sent: each one is written to the server log, with its subject and link. Real email needs `NOTIFIER=onesignal`, `ONESIGNAL_APP_ID`, `ONESIGNAL_API_KEY` and an `APP_URL`, and is only allowed on `sieve-dev` and `sieve-prod`, never on the emulators.

3. Start the emulators:

   ```bash
   npx firebase emulators:start --only auth,firestore,storage --project demo-sieve
   ```

4. In a second terminal, add the test data, then start the app:

   ```bash
   npm run seed:emulator
   npm run dev
   ```

   The app runs at http://localhost:9002. The emulators lose their data when they stop, so run the seed again after every restart.

Always pass `--project` to Firebase commands. The repo has no default project, on purpose.

### Test logins

Every account uses the password `sieve-emulator`, unless you set `SEED_PASSWORD` before seeding.

| Email | Who | Dashboard |
|---|---|---|
| `seed-admin@sieve.test` | Admin | `/admin/dashboard` |
| `seed-client@sieve.test` | Client | `/client/dashboard` |
| `seed-professional@sieve.test` | Professional | `/professional/dashboard` |
| `seed-reviewer-1@sieve.test` | Standard Reviewer | `/reviewer/dashboard` |
| `seed-reviewer-2@sieve.test` to `seed-reviewer-6@sieve.test` | Senior Reviewers | `/reviewer/dashboard` |
| `seed-reviewer-volunteer@sieve.test` | Senior Reviewer who volunteers | `/reviewer/dashboard` |

Only the admin lands on their dashboard after login. The others are sent to `/complete-registration`, which can't save their account. Ignore that page and open the dashboard address directly. Issue 07 fixes this.

## Checks

| Command | What it checks |
|---|---|
| `npm run typecheck` | Types in the app |
| `npm run typecheck:core` | Types in `packages/` |
| `npm run lint:core` | Lint rules |
| `npm run format:check:core` | Formatting in `packages/` and `eslint/` |
| `npm run test:core` | Unit tests in `packages/`, `eslint/` and `src/` |
| `npm run test:emulator` | Repositories, sessions, the seed and security rules, against the emulators |
| `npm run test:seed` | That the seed runs, and that a second run changes nothing. Stop the emulators first |
| `npm run test:coverage` | That tests cover all of the business rules |
| `npm run test:mutation` | That the tests catch deliberate mistakes |

## Read next

- [CONTEXT.md](CONTEXT.md): what each term means
- [PRD](.scratch/backend-rewrite/PRD.md): what the rebuild covers and what it leaves out
- [Issues](.scratch/backend-rewrite/issues): the work, in order
- [Decision records](docs/adr): why the system is built this way
- [Product specs](docs/feature_docs): the pilot spec and the review framework
- [AGENTS.md](AGENTS.md): guidance for AI agents
