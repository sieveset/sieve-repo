# Two-tier execution: Vercel for interactive work, Firebase Cloud Functions for background/scheduled work

Work that a user waits for runs inside Vercel (server actions / route handlers) with Genkit flows called synchronously. Work that must survive the request — AI jobs via a Firestore-triggered `aiJobs` outbox, deadline sweeps, maintenance — runs in Firebase Cloud Functions (2nd gen, TypeScript) in the Firebase GCP project, triggered by Firestore `onCreate` and native scheduled triggers. Shared feature code is imported from a shared package by both runtimes.

**Why:** Vercel Hobby functions have a 10s ceiling and no native scheduler; the current code compensates with fire-and-forget background promises that die with the serverless process. Cloud Functions give native Firestore/scheduled triggers (no polling, no double-execution race), minute-scale timeouts, same-project Firestore access, and no second cloud — the GCP project already exists.

**Considered options:**
- Everything on Vercel, outbox polled by a cron route handler — rejected for month one (10s ceiling on Hobby, secret-protected GET, claim races).
- Cloud Run for the AI worker now — rejected; no long-running or webhook-volume workload yet justifies a second compute target. It remains the extraction target when `apps/api` exists (see ADR-0001).
- Firebase Functions as the HTTP API — rejected; functions are for jobs/triggers only, never the API surface.

**Amended by ADR-0008 (2026-11-14):** hosting is Vercel: Hobby while building, Pro before launch. Hobby's ceiling is now 300 s, not 10 s. The placement rule above stands on its own — background and scheduled work belongs in Cloud Functions regardless of the web host's limits.

**Consequences:** two deploy surfaces (Vercel + `firebase deploy`); the shared package must stay free of Vercel-specific imports. Moving background work to Cloud Run later means redeploying the same modules, not rewriting them.
