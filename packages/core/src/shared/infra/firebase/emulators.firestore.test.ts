// Smoke tests for the emulator harness: `npm run test:emulator` boots Auth and Storage beside
// Firestore, under the demo project.
import { describe, expect, it } from 'vitest';
import { clearAuth, emulatorAuth, emulatorBucket } from '../../../test-support/firestore-emulator';

describe('emulator harness', () => {
  it('runs the Auth emulator: a created user can be found', async () => {
    await clearAuth();

    await emulatorAuth().createUser({ uid: 'smoke-user', email: 'smoke-user@sieve.test' });

    await expect(emulatorAuth().getUser('smoke-user')).resolves.toMatchObject({
      email: 'smoke-user@sieve.test',
    });
  });

  it('runs the Storage emulator: a written object reads back', async () => {
    const file = emulatorBucket().file('smoke/hello.txt');

    await file.save('hello, emulator');

    const [contents] = await file.download();
    expect(contents.toString()).toBe('hello, emulator');
  });
});
