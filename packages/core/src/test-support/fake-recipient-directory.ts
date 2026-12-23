import type { UserId } from '../shared/domain';
import type { Recipient, RecipientDirectory } from '../shared/infra/notifications';

/** Users added with `add`; `failWith` makes every lookup throw. */
export class FakeRecipientDirectory implements RecipientDirectory {
  private readonly recipients = new Map<UserId, Recipient>();
  private failure: Error | undefined;

  add(uid: UserId, recipient: Recipient): void {
    this.recipients.set(uid, recipient);
  }

  failWith(error: Error): void {
    this.failure = error;
  }

  find(uid: UserId): Promise<Recipient | undefined> {
    if (this.failure !== undefined) return Promise.reject(this.failure);
    return Promise.resolve(this.recipients.get(uid));
  }
}
