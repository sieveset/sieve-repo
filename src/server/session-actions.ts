'use server';

import { cookies } from 'next/headers';
import { z } from 'zod';
import { endSession, mintSession, SESSION_DURATION_MS } from '@sieve/core/infra/auth';
import { SystemClock } from '@sieve/core/infra/clock';
import { auth } from '@sieve/core/infra/firebase';
import { SESSION_COOKIE } from './auth';
import { action } from './controller';

/** Browsers ignore a `__Host-` cookie without Secure and Path=/, even one that clears it. */
const COOKIE_OPTIONS = { httpOnly: true, secure: true, path: '/', sameSite: 'lax' } as const;

/** Starts the server session from the ID token of a user who signed in within the last 5 minutes. */
export const createSession = action({
  input: z.object({ idToken: z.string().min(1) }),
  auth: 'public',
  handler: async ({ input }) => {
    const value = await mintSession({ auth: auth(), clock: new SystemClock() }, input.idToken);
    (await cookies()).set(SESSION_COOKIE, value, {
      ...COOKIE_OPTIONS,
      maxAge: SESSION_DURATION_MS / 1000,
    });
  },
});

/**
 * Ends the user's sessions on every device and clears the cookie. Public, so it also works with an
 * expired cookie. The cookie is cleared even when the revocation fails.
 */
export const destroySession = action({
  input: z.void(),
  auth: 'public',
  handler: async () => {
    const jar = await cookies();
    try {
      await endSession({ auth: auth() }, jar.get(SESSION_COOKIE)?.value);
    } finally {
      jar.set(SESSION_COOKIE, '', { ...COOKIE_OPTIONS, maxAge: 0 });
    }
  },
});
