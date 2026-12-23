import {
  NotificationFailedError,
  type Notification,
  type NotificationFailureReason,
  type Notifier,
} from '../shared/infra/notifications';

/** Records what was sent in `sent`. `failWith` makes every later send fail, recording nothing. */
export class FakeNotifier implements Notifier {
  readonly sent: Notification[] = [];
  private failure: NotificationFailureReason | Error | undefined;

  /** A reason fails with NotificationFailedError; an Error is thrown as it is. */
  failWith(failure: NotificationFailureReason | Error): void {
    this.failure = failure;
  }

  notify(notification: Notification): Promise<void> {
    if (this.failure instanceof Error) return Promise.reject(this.failure);
    if (this.failure !== undefined) {
      return Promise.reject(new NotificationFailedError(notification.kind, this.failure));
    }
    this.sent.push(notification);
    return Promise.resolve();
  }
}
