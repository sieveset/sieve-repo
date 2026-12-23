import type { DecodedIdToken, UserRecord } from 'firebase-admin/auth';
import { describe, expect, it } from 'vitest';
import { asUserId, instant, type Role } from '../../domain';
import { FakeClock } from '../../../test-support/fake-clock';
import { endSession, mintSession, verifySession, type SessionAuth } from './session';

const ADA = asUserId('ada');
const COOKIE = 'a-session-cookie';

/** An error as the Admin SDK throws it. */
function authError(code: string, message = code): Error {
  return Object.assign(new Error(message), { code });
}

/** Firebase Auth, with only the calls a test expects; any other call fails the test. */
function stubAuth(overrides: Partial<SessionAuth> = {}): SessionAuth {
  const unexpected = (call: string) => () => Promise.reject(new Error(`unexpected ${call}`));
  return {
    verifySessionCookie: unexpected('verifySessionCookie'),
    verifyIdToken: unexpected('verifyIdToken'),
    createSessionCookie: unexpected('createSessionCookie'),
    getUser: unexpected('getUser'),
    revokeRefreshTokens: unexpected('revokeRefreshTokens'),
    ...overrides,
  };
}

/** The claims a stub reads: the SDK's type also requires fields no code here uses. */
function claims(overrides: Partial<DecodedIdToken> = {}): DecodedIdToken {
  return { uid: ADA, email_verified: true, ...overrides } as DecodedIdToken;
}

const noRoles = (): Promise<readonly Role[]> => Promise.resolve([]);

describe('verifySession', () => {
  it('resolves the Principal from the cookie, with the Roles recorded on the User', async () => {
    const auth = stubAuth({ verifySessionCookie: () => Promise.resolve(claims()) });
    const loadRoles = (uid: string): Promise<readonly Role[]> =>
      Promise.resolve(uid === ADA ? ['client', 'reviewer'] : []);

    await expect(verifySession({ auth, loadRoles }, COOKIE)).resolves.toEqual({
      uid: ADA,
      roles: ['client', 'reviewer'],
      isAdmin: false,
      emailVerified: true,
    });
  });

  it.each([
    { admin: true, isAdmin: true },
    { admin: 'true', isAdmin: false },
    { admin: undefined, isAdmin: false },
  ])('takes isAdmin ($isAdmin) from an admin claim of $admin', async ({ admin, isAdmin }) => {
    const auth = stubAuth({ verifySessionCookie: () => Promise.resolve(claims({ admin })) });

    await expect(verifySession({ auth, loadRoles: noRoles }, COOKIE)).resolves.toMatchObject({
      isAdmin,
    });
  });

  it.each([true, false])(
    'asks Firebase again when the cookie says unverified: now verified is %s',
    async (emailVerified) => {
      const auth = stubAuth({
        verifySessionCookie: () => Promise.resolve(claims({ email_verified: false })),
        getUser: () => Promise.resolve({ emailVerified } as UserRecord),
      });

      await expect(verifySession({ auth, loadRoles: noRoles }, COOKIE)).resolves.toMatchObject({
        emailVerified,
      });
    },
  );

  it.each([undefined, ''])('is anonymous without a cookie (%j)', async (cookie) => {
    await expect(
      verifySession({ auth: stubAuth(), loadRoles: noRoles }, cookie),
    ).resolves.toBeNull();
  });

  it.each([
    'auth/argument-error',
    'auth/session-cookie-expired',
    'auth/session-cookie-revoked',
    'auth/user-disabled',
    'auth/user-not-found',
  ])('is anonymous when Firebase refuses the cookie with %s', async (code) => {
    const auth = stubAuth({ verifySessionCookie: () => Promise.reject(authError(code)) });

    await expect(verifySession({ auth, loadRoles: noRoles }, COOKIE)).resolves.toBeNull();
  });

  it('checks for revocation', async () => {
    const auth = stubAuth({
      verifySessionCookie: (_cookie, checkRevoked) =>
        checkRevoked === true
          ? Promise.reject(authError('auth/session-cookie-revoked'))
          : Promise.resolve(claims()),
    });

    await expect(verifySession({ auth, loadRoles: noRoles }, COOKIE)).resolves.toBeNull();
  });

  // The SDK reports both with the code of a malformed cookie. Anonymous would sign everyone out.
  it.each([
    authError('auth/internal-error'),
    authError(
      'auth/argument-error',
      'Error while making request: getaddrinfo ENOTFOUND www.googleapis.com. Error code: ENOTFOUND',
    ),
    authError('auth/argument-error', 'Error fetching public keys for Google certs: unavailable'),
  ])('rethrows a failure that says nothing about the cookie: $message', async (failure) => {
    const auth = stubAuth({ verifySessionCookie: () => Promise.reject(failure) });

    await expect(verifySession({ auth, loadRoles: noRoles }, COOKIE)).rejects.toBe(failure);
  });

  it('rethrows a failure to load the Roles, such as a corrupt users document', async () => {
    const failure = new Error('Corrupt document users/ada');
    const auth = stubAuth({ verifySessionCookie: () => Promise.resolve(claims()) });

    await expect(
      verifySession({ auth, loadRoles: () => Promise.reject(failure) }, COOKIE),
    ).rejects.toBe(failure);
  });
});

describe('mintSession', () => {
  const SIGNED_IN_AT = Date.UTC(2026, 11, 7, 9, 0, 0);
  const signedIn = claims({ auth_time: SIGNED_IN_AT / 1000 });
  const clockAfter = (ms: number): FakeClock => new FakeClock(instant(SIGNED_IN_AT + ms));

  it('turns a fresh ID token into a session cookie that lasts 7 days', async () => {
    const auth = stubAuth({
      verifyIdToken: () => Promise.resolve(signedIn),
      createSessionCookie: (idToken, { expiresIn }) =>
        Promise.resolve(`cookie for ${idToken}, ${String(expiresIn)} ms`),
    });

    await expect(mintSession({ auth, clock: clockAfter(0) }, 'token')).resolves.toBe(
      'cookie for token, 604800000 ms',
    );
  });

  it('accepts a sign-in exactly 5 minutes old, and refuses an older one', async () => {
    const auth = stubAuth({
      verifyIdToken: () => Promise.resolve(signedIn),
      createSessionCookie: () => Promise.resolve(COOKIE),
    });

    await expect(mintSession({ auth, clock: clockAfter(300_000) }, 'token')).resolves.toBe(COOKIE);
    await expect(mintSession({ auth, clock: clockAfter(300_001) }, 'token')).rejects.toMatchObject({
      name: 'UnauthenticatedError',
    });
  });

  it.each([
    'auth/argument-error',
    'auth/id-token-expired',
    'auth/id-token-revoked',
    'auth/user-disabled',
    'auth/user-not-found',
  ])('refuses an ID token Firebase refuses with %s', async (code) => {
    const auth = stubAuth({ verifyIdToken: () => Promise.reject(authError(code)) });

    await expect(mintSession({ auth, clock: clockAfter(0) }, 'token')).rejects.toMatchObject({
      name: 'UnauthenticatedError',
    });
  });

  it('checks the ID token for revocation', async () => {
    const auth = stubAuth({
      verifyIdToken: (_token, checkRevoked) =>
        checkRevoked === true
          ? Promise.reject(authError('auth/id-token-revoked'))
          : Promise.resolve(signedIn),
      createSessionCookie: () => Promise.resolve(COOKIE),
    });

    await expect(mintSession({ auth, clock: clockAfter(0) }, 'token')).rejects.toMatchObject({
      name: 'UnauthenticatedError',
    });
  });

  it('rethrows a failure that says nothing about the token', async () => {
    const failure = authError('auth/internal-error');
    const auth = stubAuth({ verifyIdToken: () => Promise.reject(failure) });

    await expect(mintSession({ auth, clock: clockAfter(0) }, 'token')).rejects.toBe(failure);
  });
});

describe('endSession', () => {
  it("revokes the refresh tokens of the cookie's user", async () => {
    const revoked: string[] = [];
    const auth = stubAuth({
      verifySessionCookie: () => Promise.resolve(claims()),
      revokeRefreshTokens: (uid) => {
        revoked.push(uid);
        return Promise.resolve();
      },
    });

    await endSession({ auth }, COOKIE);

    expect(revoked).toEqual([ADA]);
  });

  it('has nothing to end without a cookie, or with one Firebase refuses', async () => {
    const auth = stubAuth({
      verifySessionCookie: () => Promise.reject(authError('auth/session-cookie-expired')),
    });

    await expect(endSession({ auth }, undefined)).resolves.toBeUndefined();
    await expect(endSession({ auth }, COOKIE)).resolves.toBeUndefined();
  });

  it('rethrows a failed revocation', async () => {
    const failure = authError('auth/internal-error');
    const auth = stubAuth({
      verifySessionCookie: () => Promise.resolve(claims()),
      revokeRefreshTokens: () => Promise.reject(failure),
    });

    await expect(endSession({ auth }, COOKIE)).rejects.toBe(failure);
  });
});
