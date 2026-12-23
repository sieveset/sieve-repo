import { v5 as uuidv5 } from 'uuid';
import type { Logger } from '../logger';
import { notificationIdentity, type Notification } from './catalogue';
import { renderEmail } from './email';
import { NotificationFailedError, type NotificationFailureReason, type Notifier } from './notifier';
import {
  RecipientUnavailableError,
  type Recipient,
  type RecipientDirectory,
} from './recipient-directory';

/** Fixed forever: changing it would let OneSignal send every recent Notification again. */
const IDEMPOTENCY_NAMESPACE = '59c2405c-ed2f-4045-b093-a4c25713cb74';

/**
 * OneSignal's `idempotency_key` for a Notification: a UUIDv5 of its kind, identity and recipient.
 * OneSignal keeps keys for 30 days, so retrying a send within that time never sends it twice.
 */
export function idempotencyKey(notification: Notification): string {
  return uuidv5(
    `${notification.kind}#${notificationIdentity(notification)}#${notification.to}`,
    IDEMPOTENCY_NAMESPACE,
  );
}

export interface OneSignalNotifierOptions {
  readonly appId: string;
  /** The app's API key, sent as `Authorization: Key <apiKey>`. */
  readonly apiKey: string;
  /** The app's absolute base URL, for links and images. */
  readonly appUrl: string;
  readonly directory: RecipientDirectory;
  readonly fetch: typeof fetch;
  readonly logger: Logger;
  /** How long to wait for OneSignal, in milliseconds (default 10 s). */
  readonly timeoutMs?: number;
}

const ENDPOINT = 'https://api.onesignal.com/notifications?c=email';

/**
 * afterCommit callbacks are awaited before the unit of work resolves, so this wait is part of the
 * request. It fits the 300 s function limit (ADR-0008); drop it to about 5 s if that gets tight.
 */
const DEFAULT_TIMEOUT_MS = 10_000;

/** Sends Notifications as email through OneSignal, to the address Firebase Auth holds. */
export function createOneSignalNotifier(options: OneSignalNotifierOptions): Notifier {
  return {
    async notify(notification) {
      const recipient = await findRecipient(options.directory, notification);
      if (recipient === undefined)
        throw new NotificationFailedError(notification.kind, 'no-address');
      if (!recipient.verified) {
        throw new NotificationFailedError(notification.kind, 'unverified-address');
      }
      const email = renderEmail(notification, {
        appUrl: options.appUrl,
        ...(recipient.displayName !== undefined && { displayName: recipient.displayName }),
      });
      const response = await post(options, notification, {
        app_id: options.appId,
        email_to: [recipient.address],
        email_subject: email.subject,
        email_body: email.html,
        include_unsubscribed: true,
        idempotency_key: idempotencyKey(notification),
      });
      const answer = await readAnswer(response, notification);
      if (hasErrors(answer.errors)) {
        // Only the error types: their values can list addresses.
        options.logger.warn('OneSignal sent the Notification but reported errors', {
          kind: notification.kind,
          to: notification.to,
          errors: Object.keys(answer.errors),
        });
      }
    },
  };
}

async function findRecipient(
  directory: RecipientDirectory,
  notification: Notification,
): Promise<Recipient | undefined> {
  try {
    return await directory.find(notification.to);
  } catch (error) {
    if (!(error instanceof RecipientUnavailableError)) throw error;
    throw new NotificationFailedError(notification.kind, 'unavailable', { cause: error });
  }
}

async function post(
  options: OneSignalNotifierOptions,
  notification: Notification,
  body: Readonly<Record<string, unknown>>,
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      const error = new Error(`OneSignal didn't answer within ${String(timeoutMs)} ms`);
      abort.abort(error);
      reject(error);
    }, timeoutMs);
  });
  try {
    const request = options.fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Key ${options.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: abort.signal,
    });
    return await Promise.race([request, timeout]);
  } catch (error) {
    throw new NotificationFailedError(notification.kind, 'unavailable', { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

interface SentAnswer {
  readonly id?: unknown;
  readonly errors?: unknown;
}

/**
 * Throws unless OneSignal created a message. A 200 without an id means it accepted the request but
 * sent nothing (for example, a suppressed address). 429 and 5xx are worth retrying.
 */
async function readAnswer(response: Response, notification: Notification): Promise<SentAnswer> {
  const fail = (reason: NotificationFailureReason, cause?: unknown): never => {
    throw new NotificationFailedError(notification.kind, reason, { cause });
  };
  if (response.status === 429 || response.status >= 500) fail('unavailable', response.status);
  if (!response.ok) fail('rejected', response.status);
  let answer: SentAnswer;
  try {
    answer = (await response.json()) as SentAnswer;
  } catch (error) {
    return fail('unavailable', error);
  }
  // Not the answer's errors: they can list addresses.
  if (typeof answer.id !== 'string' || answer.id === '') fail('not-delivered');
  return answer;
}

function hasErrors(errors: unknown): errors is Readonly<Record<string, unknown>> {
  return typeof errors === 'object' && errors !== null && Object.keys(errors).length > 0;
}
