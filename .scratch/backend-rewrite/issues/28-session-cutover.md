# 28 — Cutover: server-owned session only, browser data access removed

Status: needs-triage

## Parent

`.scratch/backend-rewrite/PRD.md` (amendment A16; ADR-0007)

## What to build

The end of the transition in ADR-0007. Until this issue, the Firebase client SDK stays signed in beside the
`__Host-session` cookie only so un-migrated legacy pages keep working. This issue removes that:

- Sign-in switches to `inMemoryPersistence`: the client SDK signs in, calls `createSession`, then signs out.
- Delete every remaining `firebase/firestore` import from `src/` (and its export from `src/lib/firebase.ts`; Storage and
  the Realtime Database went in issue 02 task 5); widen the ESLint ban from new code to all of `src/`.
- Remove the last legacy Firestore blocks: `users` reads (owner and admin) and `posts`, with their tests and the `posts`
  index. Firestore rules become deny-all (`allow read, write: if false`). Storage rules already are.
- Decide whether the blog is migrated to server reads or deleted (the PRD cuts it).
- Remove the transition fallback (sign out the client SDK on `unauthenticated`), since there is no client session left.
- Any legacy page still on client data access is migrated or deleted.

## Acceptance criteria

- [ ] `grep -rE "firebase/(firestore|storage|database)" src packages` finds nothing; lint enforces it repo-wide
- [ ] Rules tests: every browser read and write on Firestore and Storage is denied, for signed-in and anonymous users
- [ ] After sign-in, the browser holds no Firebase refresh token (IndexedDB/localStorage empty of Firebase auth state);
      the only credential is the `__Host-session` cookie
- [ ] Signing out revokes refresh tokens and clears the cookie; the next request is `unauthenticated`
- [ ] Dev smoke test: every role's main pages work after the cutover
- [ ] The `users` read and `posts` rules, their tests and the `posts` index are gone, and every remaining page that used
      them is replaced or deleted. No page loads forever

## Blocked by

- `16-admin-content.md` (the last feature issue to migrate legacy pages)
- Every feature issue that migrates legacy pages (06, 07, 08, 09, 10, 13, 14, 15)

## Comments

- 2026-12-07 — Issue 02 task 5 grilling: the messages page, the Realtime Database and all Storage access are already gone. Each feature issue removes its own rules blocks (the tables in issue 02 task 5), so only `users` reads and `posts` are left for this one.
