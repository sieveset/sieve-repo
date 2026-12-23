import type { Notification, NotificationKind } from './catalogue';

/**
 * Sends Notifications. Services state what happened; the adapter owns the wording, the HTML, the
 * links and the channel. Call it from `tx.afterCommit`, never inside a unit of work.
 */
export interface Notifier {
  /** Resolves once the provider has accepted the email. Throws NotificationFailedError otherwise. */
  notify(notification: Notification): Promise<void>;
}

/**
 * Why a Notification wasn't sent:
 * - `unavailable`: the provider or Firebase Auth couldn't be reached or answered too late. The email
 *   may have gone out; retrying is safe, because the send is idempotent.
 * - `rejected`: the provider refused the request.
 * - `not-delivered`: the provider accepted the request but created no message.
 * - `no-address`: the User doesn't exist in Firebase Auth, or has no email.
 * - `unverified-address`: the User's email isn't verified.
 */
export type NotificationFailureReason =
  'unavailable' | 'rejected' | 'not-delivered' | 'no-address' | 'unverified-address';

/** A Notification that wasn't sent. Its message never contains an address. */
export class NotificationFailedError extends Error {
  readonly kind: NotificationKind;
  readonly reason: NotificationFailureReason;
  /** Only `unavailable` is worth retrying. */
  readonly retryable: boolean;

  constructor(kind: NotificationKind, reason: NotificationFailureReason, options?: ErrorOptions) {
    super(`Notification ${kind} not sent: ${reason}`, options);
    this.name = 'NotificationFailedError';
    this.kind = kind;
    this.reason = reason;
    this.retryable = reason === 'unavailable';
  }
}
