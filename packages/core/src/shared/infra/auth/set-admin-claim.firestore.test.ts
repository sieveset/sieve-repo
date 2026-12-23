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
import { mintSession, verifySession, type VerifySessionDeps } from './session';
import { setAdminClaim, type SetAdminClaimDeps } from './set-admin-claim';

const EMAIL = 'ada@sieve.test';
const PASSWORD = 'correct-horse';

function deps(): SetAdminClaimDeps & VerifySessionDeps {
  const users = new UserRepository({ reader: new FirestoreDocumentReader(emulatorFirestore()) });
  return { auth: emulatorAuth(), loadRoles: (uid) => users.loadRoles(uid) };
}

async function claimsOfAda(): Promise<unknown> {
  return (await emulatorAuth().getUser('ada')).customClaims;
}

async function signIn(): Promise<string> {
  const idToken = await signInOnEmulator(EMAIL, PASSWORD);
  return mintSession({ auth: emulatorAuth(), clock: new SystemClock() }, idToken);
}

beforeEach(async () => {
  await Promise.all([clearAuth(), clearFirestore()]);
  await emulatorAuth().createUser({
    uid: 'ada',
    email: EMAIL,
    password: PASSWORD,
    emailVerified: true,
  });
});

describe('setAdminClaim', () => {
  it.each(['ada', EMAIL])('grants the claim to %s and keeps their other claims', async (user) => {
    await emulatorAuth().setCustomUserClaims('ada', { beta: true });

    await expect(setAdminClaim(deps(), user, true)).resolves.toEqual({ uid: 'ada', warnings: [] });

    await expect(claimsOfAda()).resolves.toEqual({ beta: true, admin: true });
  });

  it('removes only the admin claim, and ends their sessions', async () => {
    await emulatorAuth().setCustomUserClaims('ada', { beta: true, admin: true });
    const cookie = await signIn();
    await sleep(1100); // Firebase compares sign-in and revocation times in whole seconds.

    await expect(setAdminClaim(deps(), 'ada', false)).resolves.toEqual({
      uid: 'ada',
      warnings: [],
    });

    await expect(claimsOfAda()).resolves.toEqual({ beta: true });
    await expect(verifySession(deps(), cookie)).resolves.toBeNull();
  });

  it('keeps existing sessions when granting', async () => {
    const cookie = await signIn();
    await sleep(1100);

    await setAdminClaim(deps(), 'ada', true);

    await expect(verifySession(deps(), cookie)).resolves.toMatchObject({ uid: 'ada' });
  });

  it('warns about what still keeps a new admin out of the console, and changes neither', async () => {
    const legacyDoc = { userType: 'client', email: EMAIL };
    await emulatorAuth().updateUser('ada', { emailVerified: false });
    await emulatorFirestore().doc('users/ada').set(legacyDoc);

    await expect(setAdminClaim(deps(), 'ada', true)).resolves.toEqual({
      uid: 'ada',
      warnings: ['email-unverified', 'corrupt-users-document'],
    });

    await expect(claimsOfAda()).resolves.toEqual({ admin: true });
    expect((await emulatorAuth().getUser('ada')).emailVerified).toBe(false);
    expect((await emulatorFirestore().doc('users/ada').get()).data()).toEqual(legacyDoc);
  });

  it('fails for an unknown user', async () => {
    await expect(setAdminClaim(deps(), 'nobody', true)).rejects.toMatchObject({
      code: 'auth/user-not-found',
    });
  });
});
