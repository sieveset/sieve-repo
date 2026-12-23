import { beforeEach } from 'vitest';
import { clearFirestore, firestoreBackend } from '../../../test-support/firestore-emulator';
import { describeUnitOfWorkContract } from '../../../test-support/unit-of-work.contract';

beforeEach(clearFirestore);

describeUnitOfWorkContract('Firestore emulator', firestoreBackend);
