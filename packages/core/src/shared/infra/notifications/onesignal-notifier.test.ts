import { describe, expect, it } from 'vitest';
import { asUserId } from '../../domain';
import { FakeLogger } from '../../../test-support/fake-logger';
import { FakeRecipientDirectory } from '../../../test-support/fake-recipient-directory';
import { ONE_OF_EACH } from '../../../test-support/notification-fixtures';
import { describeNotifierContract } from '../../../test-support/notifier.contract';
import type { Notification } from './catalogue';
import { renderEmail } from './email';
import { NotificationFailedError, type NotificationFailureReason } from './notifier';
import { createOneSignalNotifier, idempotencyKey } from './onesignal-notifier';
import { RecipientUnavailableError } from './recipient-directory';

const APP_URL = 'https://app.sieve.test';
const ADMITTED: Notification = ONE_OF_EACH['reviewer-admitted'];
const UUID_V5 = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface SentRequest {
  readonly url: string;
  readonly method: string | undefined;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Record<string, unknown>;
}

/** A fetch that records each request and answers with `respond`. */
function fakeFetch(respond: () => Promise<Response> | Response = () => sentResponse()) {
  const requests: SentRequest[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    requests.push({
      url: input instanceof Request ? input.url : input.toString(),
      method: init?.method,
      headers: init?.headers as Record<string, string>,
      body: JSON.parse(init?.body as string) as Record<string, unknown>,
    });
    return respond();
  };
  return { fetch, requests };
}

function sentResponse(body: Record<string, unknown> = { id: 'message-1' }): Response {
  return Response.json(body, { status: 200 });
}

function setup(respond?: () => Promise<Response> | Response) {
  const directory = new FakeRecipientDirectory();
  directory.add(asUserId('ada'), {
    address: 'ada@example.com',
    verified: true,
    displayName: 'Ada',
  });
  const { fetch, requests } = fakeFetch(respond);
  const logger = new FakeLogger();
  const notifier = createOneSignalNotifier({
    appId: 'app-1',
    apiKey: 'key-1',
    appUrl: APP_URL,
    directory,
    fetch,
    logger,
    timeoutMs: 50,
  });
  return { notifier, directory, requests, logger };
}

describeNotifierContract('OneSignal', () => setup().notifier);

describe('idempotencyKey', () => {
  it('is a version 5 UUID', () => {
    expect(idempotencyKey(ADMITTED)).toMatch(UUID_V5);
  });

  it('is the same for the same event', () => {
    expect(idempotencyKey({ ...ADMITTED })).toBe(idempotencyKey(ADMITTED));
  });

  it.each<[string, Notification]>([
    ['another decision', { ...ADMITTED, decisionId: 'decision-2' }],
    ['another recipient', { ...ADMITTED, to: asUserId('grace') }],
    ['another kind', { ...ADMITTED, kind: 'reviewer-turned-down' }],
  ])('differs for %s', (_label, other) => {
    expect(idempotencyKey(other)).not.toBe(idempotencyKey(ADMITTED));
  });
});

describe('OneSignal notifier', () => {
  it('sends one email to the verified address, even if they opted out of Broadcasts', async () => {
    const { notifier, requests } = setup();

    await notifier.notify(ADMITTED);

    const rendered = renderEmail(ADMITTED, { appUrl: APP_URL, displayName: 'Ada' });
    expect(requests).toEqual([
      {
        url: 'https://api.onesignal.com/notifications?c=email',
        method: 'POST',
        headers: { Authorization: 'Key key-1', 'Content-Type': 'application/json' },
        body: {
          app_id: 'app-1',
          email_to: ['ada@example.com'],
          email_subject: rendered.subject,
          email_body: rendered.html,
          include_unsubscribed: true,
          idempotency_key: idempotencyKey(ADMITTED),
        },
      },
    ]);
  });

  it.each<[string, NotificationFailureReason, Notification]>([
    ['a User missing from Firebase Auth', 'no-address', { ...ADMITTED, to: asUserId('nobody') }],
    [
      'a User with an unverified address',
      'unverified-address',
      { ...ADMITTED, to: asUserId('eve') },
    ],
  ])('sends nothing to %s, and says why', async (_label, reason, notification) => {
    const { notifier, directory, requests } = setup();
    directory.add(asUserId('eve'), { address: 'eve@example.com', verified: false });

    const failure = await failureOf(notifier.notify(notification));

    expect(failure).toMatchObject({ kind: 'reviewer-admitted', reason, retryable: false });
    expect(failure.message).not.toContain('@');
    expect(requests).toEqual([]);
  });

  it('reports an unreachable directory as unavailable, sending nothing', async () => {
    const { notifier, directory, requests } = setup();
    directory.failWith(new RecipientUnavailableError());

    const failure = await failureOf(notifier.notify(ADMITTED));

    expect(failure).toMatchObject({ reason: 'unavailable', retryable: true });
    expect(requests).toEqual([]);
  });

  it.each<[string, () => Response | Promise<Response>, NotificationFailureReason, boolean]>([
    ['a 400', () => Response.json({ errors: ['bad'] }, { status: 400 }), 'rejected', false],
    ['a 403', () => Response.json({ errors: ['no'] }, { status: 403 }), 'rejected', false],
    ['a 429', () => Response.json({ errors: ['slow down'] }, { status: 429 }), 'unavailable', true],
    ['a 503', () => new Response('unavailable', { status: 503 }), 'unavailable', true],
    ['a network error', () => Promise.reject(new TypeError('fetch failed')), 'unavailable', true],
    [
      'a 200 with no message id',
      () => sentResponse({ id: '', errors: ['All included players are not subscribed'] }),
      'not-delivered',
      false,
    ],
    ['a 200 that is not JSON', () => new Response('<html>', { status: 200 }), 'unavailable', true],
  ])('maps %s to the right failure', async (_label, respond, reason, retryable) => {
    const { notifier } = setup(respond);

    const failure = await failureOf(notifier.notify(ADMITTED));

    expect(failure).toMatchObject({ reason, retryable });
  });

  it('gives up after the timeout, as unavailable', async () => {
    const { notifier } = setup(() => new Promise<Response>(() => undefined));

    const failure = await failureOf(notifier.notify(ADMITTED));

    expect(failure).toMatchObject({ reason: 'unavailable', retryable: true });
  });

  it('counts a message sent with errors as sent, warning without the address', async () => {
    const { notifier, logger } = setup(() =>
      sentResponse({ id: 'message-1', errors: { invalid_email_tokens: ['ada@example.com'] } }),
    );

    await notifier.notify(ADMITTED);

    expect(logger.entries).toEqual([
      {
        severity: 'WARNING',
        message: 'OneSignal sent the Notification but reported errors',
        context: { kind: 'reviewer-admitted', to: 'ada', errors: ['invalid_email_tokens'] },
      },
    ]);
    expect(JSON.stringify(logger.entries)).not.toContain('@');
  });
});

async function failureOf(sending: Promise<void>): Promise<NotificationFailedError> {
  try {
    await sending;
  } catch (error) {
    if (error instanceof NotificationFailedError) return error;
    throw error;
  }
  throw new Error('expected the send to fail with NotificationFailedError');
}
