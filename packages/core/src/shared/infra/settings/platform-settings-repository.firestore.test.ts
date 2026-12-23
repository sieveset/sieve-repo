import { beforeEach } from 'vitest';
import { clearFirestore, firestoreBackend } from '../../../test-support/firestore-emulator';
import { describeVersionedRepositoryContract } from '../../../test-support/versioned-repository.contract';
import { PLATFORM_SETTINGS_FIXTURE } from '../../../test-support/versioned-fixtures';

beforeEach(clearFirestore);

describeVersionedRepositoryContract(
  'Firestore emulator',
  firestoreBackend,
  PLATFORM_SETTINGS_FIXTURE,
);
