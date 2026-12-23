import { beforeEach } from 'vitest';
import { clearFirestore, firestoreBackend } from '../../../test-support/firestore-emulator';
import { describePublishSettingsContract } from '../../../test-support/publish-settings.contract';

beforeEach(clearFirestore);

describePublishSettingsContract('Firestore emulator', firestoreBackend);
