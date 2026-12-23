import { fakeBackend } from '../../../test-support/fake-unit-of-work';
import { describePublishSettingsContract } from '../../../test-support/publish-settings.contract';

describePublishSettingsContract('in-memory fake', fakeBackend);
