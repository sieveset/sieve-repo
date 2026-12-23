import { fakeBackend } from '../../../test-support/fake-unit-of-work';
import { describeUserRepositoryContract } from '../../../test-support/user-repository.contract';

describeUserRepositoryContract('in-memory fake', fakeBackend);
