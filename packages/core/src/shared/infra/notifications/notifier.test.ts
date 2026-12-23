import { FakeNotifier } from '../../../test-support/fake-notifier';
import { describeNotifierContract } from '../../../test-support/notifier.contract';

describeNotifierContract('fake', () => new FakeNotifier());
