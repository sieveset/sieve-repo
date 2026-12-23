# Vercel hosts the web app (Hobby while building, Pro before launch); we stay portable by rule

The Next.js app is hosted on Vercel. During development it runs on the free Hobby plan, whose limits (300 s function duration, 1M invocations a month, branch-specific Preview env vars, Deploy Hooks) cover everything this rebuild needs. **Pro is required before production launch**, defined as the first real Client or the first live payment: a commercial product taking payments is expected to pay for hosting, and Hobby's terms restrict it to personal, non-commercial use. Whether building on Hobby before launch fits Vercel's definition of commercial use is the owner's call, made against the Fair Use section of Vercel's Terms. If in doubt, the portability rules below make Firebase App Hosting or Cloud Run a no-code-change fallback. We keep hosting replaceable by following these rules, so that moving to another Node host (Cloud Run, Firebase App Hosting, any `next start` target) is a weekend's work, not a rewrite:

- **No `@vercel/*` runtime dependencies.** No Vercel KV, Blob, Edge Config, Analytics or similar. Durable state lives in Firebase.
- **Schedules live in Cloud Functions** (ADR-0003), never in `vercel.json` `crons`. The legacy `/api/cron` entry is deleted in issue 02 task 5; issue 11 rebuilds its tasks as scheduled functions.
- **Configuration is plain environment variables**, parsed once by `shared/infra/config`. Behaviour keys on our own `SIEVE_ENV`, never on `VERCEL_ENV` or other platform variables.
- **Node.js runtime only**, and only Next features that `next start` supports. No Edge-runtime-only code (the Admin SDK needs Node anyway).

**Why:** Vercel is the lowest-effort host for Next.js today, but the backend is designed to outlive any host decision (ADR-0001 already keeps Cloud Run as the extraction target). Lock-in comes from small conveniences adopted one at a time, so the line is drawn by rule rather than reviewed case by case.

**Considered options:**
- Staying on Hobby after launch: free, but its terms restrict it to non-commercial use.
- Firebase App Hosting now: keeps everything in one cloud, but Vercel's deploy and preview workflow is already in place and costs less effort this month.
- Allowing Vercel add-ons where convenient: faster in the moment, but each one turns leaving into a rewrite.

**Consequences:**
- ESLint bans `@vercel/*` imports repo-wide.
- With branch protection unavailable (GitHub Free, private repository), deploy safety comes from CI. The Firestore rules-deploy job `needs` the `backend-core` job in the same workflow. From issue 04 (live money), Vercel's automatic production deploy of `main` is turned off (`git.deploymentEnabled.main: false`), and the CI workflow triggers the production deploy through a deploy hook only after the checks pass. That deploy hook is the only Vercel-specific piece of the pipeline, and replacing it is part of the weekend move.
- ADR-0003's tier placement rule (user-facing work on the web host, background and scheduled work in Cloud Functions) stands on its own. It was written against Hobby's old 10 s ceiling, but it doesn't depend on any plan's limits.
- Hobby can't connect to Git repositories owned by a GitHub organization, so the repo stays under a personal account until the move to Pro.
- The Pro upgrade is a launch gate, recorded as an acceptance criterion on issue 17.
