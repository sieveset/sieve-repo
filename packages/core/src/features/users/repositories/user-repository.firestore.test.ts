import { beforeEach } from 'vitest';
import { clearFirestore, firestoreBackend } from '../../../test-support/firestore-emulator';
import { describeUserRepositoryContract } from '../../../test-support/user-repository.contract';

beforeEach(clearFirestore);

describeUserRepositoryContract('Firestore emulator', firestoreBackend);
