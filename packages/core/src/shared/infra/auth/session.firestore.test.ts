// The session functions against real Firebase behaviour, on the Auth emulator.
import { setTimeout as sleep } from 'node:timers/promises';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAuth,
  clearFirestore,
  emulatorAuth,
  emulatorFirestore,
  signInOnEmulator,
} from '../../../test-support/firestore-emulator';
import { UserRepository } from '../../../features/users';
import { SystemClock } from '../clock';
import { FirestoreDocumentReader } from '../uow';
import { endSession, mintSession, verifySession, type VerifySessionDeps } from './session';

const EMAIL = 'ada@sieve.test';
const PASSWORD = 'correct-horse';
const clock = new SystemClock();

function deps(): VerifySessionDeps {
  const users = new UserRepository({ reader: new FirestoreDocumentReader(emulatorFirestore()) });
  return { auth: emulatorAuth(), loadRoles: (uid) => users.loadRoles(uid) };
}

async function signIn(): Promise<string> {
  return mintSession({ auth: emulatorAuth(), clock }, await signInOnEmulator(EMAIL, PASSWORD));
}

/** Firebase compares sign-in and revocation times in whole seconds. */
const nextSecond = (): Promise<void> => sleep(1100);

beforeEach(async () => {
  await Promise.all([clearAuth(), clearFirestore()]);
  await emulatorAuth().createUser({
    uid: 'ada',
    email: EMAIL,
    password: PASSWORD,
    emailVerified: true,
  });
});

describe('a session on the Auth emulator', () => {
  it('signs in, resolves the Principal, and is anonymous once ended', async () => {
    const cookie = await signIn();

    await expect(verifySession(deps(), cookie)).resolves.toEqual({
      uid: 'ada',
      roles: [],
      isAdmin: false,
      emailVerified: true,
    });

    await nextSecond();
    await endSession(deps(), cookie);

    await expect(verifySession(deps(), cookie)).resolves.toBeNull();
  });

  it('carries the admin claim from the next sign-in on', async () => {
    const before = await signIn();
    await emulatorAuth().setCustomUserClaims('ada', { admin: true });
    const after = await signIn();

    await expect(verifySession(deps(), before)).resolves.toMatchObject({ isAdmin: false });
    await expect(verifySession(deps(), after)).resolves.toMatchObject({ isAdmin: true });
  });

  it('sees a verified email on the next request, without a new session', async () => {
    await emulatorAuth().updateUser('ada', { emailVerified: false });
    const cookie = await signIn();
    await expect(verifySession(deps(), cookie)).resolves.toMatchObject({ emailVerified: false });

    await emulatorAuth().updateUser('ada', { emailVerified: true });

    await expect(verifySession(deps(), cookie)).resolves.toMatchObject({ emailVerified: true });
  });

  it('is anonymous for a malformed cookie, a disabled user and a deleted one', async () => {
    const cookie = await signIn();
    await expect(verifySession(deps(), 'not-a-cookie')).resolves.toBeNull();

    await emulatorAuth().updateUser('ada', { disabled: true });
    await expect(verifySession(deps(), cookie)).resolves.toBeNull();

    await emulatorAuth().deleteUser('ada');
    await expect(verifySession(deps(), cookie)).resolves.toBeNull();
  });

  it('refuses to start a session from an invalid or a revoked ID token', async () => {
    const auth = emulatorAuth();
    const idToken = await signInOnEmulator(EMAIL, PASSWORD);
    await nextSecond();
    await auth.revokeRefreshTokens('ada');

    const refused = { name: 'UnauthenticatedError' };
    await expect(mintSession({ auth, clock }, 'not-a-token')).rejects.toMatchObject(refused);
    await expect(mintSession({ auth, clock }, idToken)).rejects.toMatchObject(refused);
  });
});
