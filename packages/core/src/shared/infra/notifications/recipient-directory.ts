import type { UserId } from '../../domain';

/** Where a Notification for a User goes, looked up at send time. */
export interface Recipient {
  readonly address: string;
  readonly verified: boolean;
  readonly displayName?: string;
}

/** Finds Users' email addresses. Only adapters use it: services never handle addresses. */
export interface RecipientDirectory {
  /** The User's address, or undefined when they don't exist or have no email. */
  find(uid: UserId): Promise<Recipient | undefined>;
}

/** The directory couldn't be reached: the lookup may succeed if retried. */
export class RecipientUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('The recipient directory is unavailable', options);
    this.name = 'RecipientUnavailableError';
  }
}
