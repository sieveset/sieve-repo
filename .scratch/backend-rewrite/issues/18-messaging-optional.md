# 18 — Messaging (optional stretch)

Status: ready-for-agent

**Optional — pick up only if the month has slack after 17.**

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

Client ↔ Professional/shortlisted-candidate messaging in a new `collaboration` feature slice:

- Conversation open restricted to parties of an active/hired Job (Principal check in the service).
- Message send/receive, with a live view that polls through React Query over a GET route handler (ADR-0007).
- Notification (OneSignal) on new message.
- Repositories for conversations; no raw client writes (rules already deny).

## Acceptance criteria

- [ ] A Client and a shortlisted Professional can open a conversation in dev and exchange messages; new ones appear without a reload
- [ ] A third user cannot read or write the conversation (service + rules tests)
- [ ] New-message notification fires for the other party

## Blocked by

- `13-hire-flow.md`

## Comments

- 2026-11-14 — Infra grilling session (issue 02, ADR-0007, PRD A16): no `onSnapshot` — the live conversation view polls through React Query over a GET route handler (SSE is the upgrade path if polling proves inadequate). If this issue is not built before issue 28, the legacy messages page (client Firestore + Realtime Database) is removed at cutover.
- 2026-12-07 — Issue 02 task 5 grilling: the legacy messages page, its calls and the Realtime Database are already deleted, so this issue starts fresh. The rules deny `conversations`, `calls` and the `chats/` storage path, and there is no Realtime Database in the new projects. Calls stay out of scope (PRD).
