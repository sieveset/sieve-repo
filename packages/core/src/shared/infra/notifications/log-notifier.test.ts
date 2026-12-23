import { describe, expect, it } from 'vitest';
import { FakeLogger } from '../../../test-support/fake-logger';
import { ONE_OF_EACH } from '../../../test-support/notification-fixtures';
import { describeNotifierContract } from '../../../test-support/notifier.contract';
import { createLogNotifier } from './log-notifier';

const APP_URL = 'https://app.sieve.test';

describeNotifierContract('log', () =>
  createLogNotifier({ appUrl: APP_URL, logger: new FakeLogger() }),
);

describe('log notifier', () => {
  it('logs the kind, recipient, subject and link, and never the HTML', async () => {
    const logger = new FakeLogger();

    await createLogNotifier({ appUrl: APP_URL, logger }).notify(ONE_OF_EACH['reviewer-admitted']);

    expect(logger.entries).toEqual([
      {
        severity: 'INFO',
        message: 'Notification (log only, not sent)',
        context: {
          kind: 'reviewer-admitted',
          to: 'ada',
          subject: "You're now a Sieve Reviewer",
          link: 'https://app.sieve.test/reviewer/dashboard',
        },
      },
    ]);
  });
});
