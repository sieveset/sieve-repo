import { fakeBackend } from '../../../test-support/fake-unit-of-work';
import { describeVersionedRepositoryContract } from '../../../test-support/versioned-repository.contract';
import { PRICING_SCHEDULE_FIXTURE } from '../../../test-support/versioned-fixtures';

describeVersionedRepositoryContract('in-memory fake', fakeBackend, PRICING_SCHEDULE_FIXTURE);
