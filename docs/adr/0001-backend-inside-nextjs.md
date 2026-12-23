# Backend lives inside the Next.js app, not a separate API service

The backend rewrite happens *inside* the existing Next.js app: interactive mutations are thin Server Actions, and webhooks/cron are route handlers. Both delegate to a shared feature-sliced layer (controllers → services → domain ← repositories). No NestJS service, no separate repo, no second cloud, in the first month.

**Why:** solo developer, one-month deadline, production payments. A separate API adds a transport, auth-token propagation, a deploy pipeline, and frontend churn (every page would change from calling actions to fetching HTTP) — none of which buys anything before the API has a reason to exist (webhook volume, long-running workers, independent cadence).

**Considered options:**
- NestJS API (separate app or monorepo package) — rejected for month one; the same layering is expressible inside Next.js with less surface.
- Cloud Run API now — rejected; extraction target only.

**Consequences:** the feature modules (domain, services, repositories) are written framework-light on purpose. When webhook volume or long-running work justifies it, `apps/api` on Cloud Run is an *extraction* of the same modules, not a rewrite. See ADR-0003 for the background-compute side of that line.

**Extraction triggers (check, don't guess):** extract when any of — (a) webhook processing exceeds Vercel/Functions throughput or reliability in practice, (b) a flow repeatedly exceeds the tier-2 function ceiling (already requires checkpointing), or (c) the API needs an independent deploy cadence the web app can't share. Absent all three, stay put.
