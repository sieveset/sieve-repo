import { beforeEach } from 'vitest';
import { clearFirestore, firestoreBackend } from '../../../test-support/firestore-emulator';
import { describeVersionedRepositoryContract } from '../../../test-support/versioned-repository.contract';
import { PRICING_SCHEDULE_FIXTURE } from '../../../test-support/versioned-fixtures';

beforeEach(clearFirestore);

describeVersionedRepositoryContract(
  'Firestore emulator',
  firestoreBackend,
  PRICING_SCHEDULE_FIXTURE,
);
