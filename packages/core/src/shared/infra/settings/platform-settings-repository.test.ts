import { fakeBackend } from '../../../test-support/fake-unit-of-work';
import { describeVersionedRepositoryContract } from '../../../test-support/versioned-repository.contract';
import { PLATFORM_SETTINGS_FIXTURE } from '../../../test-support/versioned-fixtures';

describeVersionedRepositoryContract('in-memory fake', fakeBackend, PLATFORM_SETTINGS_FIXTURE);
