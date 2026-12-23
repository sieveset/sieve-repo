# 03 — Background execution: aiJobs outbox + Cloud Functions

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

The tier-2 execution path (ADR-0003). Creating an `aiJobs` document **is** the trigger — no polling, no claim races, no secret-protected GET.

- Outbox primitive in the shared core: create `aiJobs` doc (`{ type, payload, status: pending, attempts }`), complete/fail transitions, retry with attempt counter, dead-letter after N attempts.
- Firebase Cloud Function (2nd gen, TypeScript) with a Firestore `onCreate` trigger on `aiJobs` that dispatches to a flow handler by `type` and records the outcome.
- One scheduled-trigger Function stub (the reviewer deadline sweep and the Inconclusive-batch grace-period sweep in later issues plug into it).
- The Function imports the shared feature code from a shared package — no Vercel-specific imports in shared code.
- A demo job type end-to-end (a trivial echo/transform job) so the whole path is provable without any real AI flow.

## Acceptance criteria

- [ ] Creating an `aiJobs` doc in the dev environment triggers the Function and the doc ends `succeeded` with a result
- [ ] A failing job retries up to the attempt limit, then lands in dead-letter state
- [ ] No double-execution: the same doc never runs two flows (idempotent claim semantics)
- [ ] Scheduled trigger stub fires on schedule in dev (verify via trigger config + manual test invocation)
- [ ] Shared package import works from the Function deploy; Vercel and Functions both run the same shared code

## Blocked by

- `02-infra-foundation.md`
