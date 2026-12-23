import { beforeEach, describe, expect, it } from 'vitest';
import { asUserId } from '../../domain';
import { clearAuth, emulatorAuth } from '../../../test-support/firestore-emulator';
import { FirebaseRecipientDirectory } from './firebase-recipient-directory';

const directory = () => new FirebaseRecipientDirectory(emulatorAuth());

beforeEach(async () => {
  await clearAuth();
});

describe('FirebaseRecipientDirectory (Auth emulator)', () => {
  it("finds a User's address, whether it is verified, and their name", async () => {
    await emulatorAuth().createUser({
      uid: 'ada',
      email: 'ada@example.com',
      emailVerified: true,
      displayName: 'Ada Lovelace',
    });
    await emulatorAuth().createUser({ uid: 'eve', email: 'eve@example.com' });

    await expect(directory().find(asUserId('ada'))).resolves.toEqual({
      address: 'ada@example.com',
      verified: true,
      displayName: 'Ada Lovelace',
    });
    await expect(directory().find(asUserId('eve'))).resolves.toEqual({
      address: 'eve@example.com',
      verified: false,
    });
  });

  it('finds nothing for a missing User or one without an email', async () => {
    await emulatorAuth().createUser({ uid: 'phone-only', phoneNumber: '+15555550100' });

    await expect(directory().find(asUserId('nobody'))).resolves.toBeUndefined();
    await expect(directory().find(asUserId('phone-only'))).resolves.toBeUndefined();
  });
});
