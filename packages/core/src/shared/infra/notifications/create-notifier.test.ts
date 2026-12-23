import { describe, expect, it } from 'vitest';
import { asUserId } from '../../domain';
import { FakeLogger } from '../../../test-support/fake-logger';
import { FakeRecipientDirectory } from '../../../test-support/fake-recipient-directory';
import { ONE_OF_EACH } from '../../../test-support/notification-fixtures';
import { createNotifier } from './create-notifier';

const APP_URL = 'https://app.sieve.test';
const ADMITTED = ONE_OF_EACH['reviewer-admitted'];

function setup() {
  const directory = new FakeRecipientDirectory();
  directory.add(asUserId('ada'), { address: 'ada@example.com', verified: true });
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fetch = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    calls.push({ url: input instanceof Request ? input.url : input.toString(), init });
    return Promise.resolve(Response.json({ id: 'message-1' }));
  };
  const logger = new FakeLogger();
  return { deps: { directory, fetch, logger }, calls, logger };
}

describe('createNotifier', () => {
  it('logs with `log`, and never calls OneSignal', async () => {
    const { deps, calls, logger } = setup();

    await createNotifier({ kind: 'log', appUrl: APP_URL }, deps).notify(ADMITTED);

    expect(calls).toEqual([]);
    expect(logger.entries).toMatchObject([{ message: 'Notification (log only, not sent)' }]);
  });

  it('sends through OneSignal with `onesignal`, with its app id and key', async () => {
    const { deps, calls } = setup();

    await createNotifier(
      { kind: 'onesignal', appId: 'app-1', apiKey: 'key-1', appUrl: APP_URL },
      deps,
    ).notify(ADMITTED);

    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call?.url).toBe('https://api.onesignal.com/notifications?c=email');
    expect(call?.init?.headers).toMatchObject({ Authorization: 'Key key-1' });
    expect(JSON.parse(call?.init?.body as string)).toMatchObject({ app_id: 'app-1' });
  });
});
