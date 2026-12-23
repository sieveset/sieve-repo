// The browser has no access to Storage at all (ADR-0007, issue 02 task 5).
import {
  assertFails,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  deleteObject,
  getBytes,
  getDownloadURL,
  listAll,
  ref,
  uploadString,
} from 'firebase/storage';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { emulatorBucket } from '../../../test-support/firestore-emulator';
import { admin, rulesEnvironment, signedInAs } from '../../../test-support/rules-emulator';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await rulesEnvironment();
});
afterAll(() => env.cleanup());

const CALLERS: [string, () => RulesTestContext][] = [
  ['an anonymous visitor', () => env.unauthenticatedContext()],
  ['the signed-in user whose uid is in the path', () => signedInAs(env, 'someone')],
  ['an admin', () => admin(env)],
];

describe.each(['portfolios/someone', 'careers', 'chats/conversation', 'any-new-path'])(
  'the storage path %s/',
  (folder) => {
    it.each(CALLERS)('refuses upload, read, list and delete by %s', async (_caller, contextFor) => {
      // The Admin SDK bypasses the rules, so there is something to read and delete.
      await emulatorBucket().file(`${folder}/existing.txt`).save('private');
      const storage = contextFor().storage();

      await assertFails(uploadString(ref(storage, `${folder}/new.txt`), 'hello'));
      await assertFails(getBytes(ref(storage, `${folder}/existing.txt`)));
      await assertFails(getDownloadURL(ref(storage, `${folder}/existing.txt`)));
      await assertFails(listAll(ref(storage, folder)));
      await assertFails(deleteObject(ref(storage, `${folder}/existing.txt`)));
    });
  },
);
