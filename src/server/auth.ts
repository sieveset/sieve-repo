// Never add 'use server' here: it would turn every export into an endpoint the browser can call.
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { verifySession, type Principal } from '@sieve/core/infra/auth';
import { auth, firestore } from '@sieve/core/infra/firebase';
import { FirestoreDocumentReader } from '@sieve/core/infra/uow';
import { UserRepository } from '@sieve/core/users';

/** The `__Host-` prefix makes browsers insist on Secure, Path=/ and no Domain. */
export const SESSION_COOKIE = '__Host-session';

/**
 * The Principal behind the current request, or null for an anonymous visitor. Verified once per
 * request, however many callers ask. Pass it to a guard from `@sieve/core/infra/auth`.
 */
export const getPrincipal = cache(async (): Promise<Principal | null> => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  const users = new UserRepository({ reader: new FirestoreDocumentReader(firestore()) });
  return verifySession({ auth: auth(), loadRoles: (uid) => users.loadRoles(uid) }, cookie);
});
