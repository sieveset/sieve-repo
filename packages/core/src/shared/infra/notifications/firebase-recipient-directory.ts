import type { Auth } from 'firebase-admin/auth';
import type { UserId } from '../../domain';
import {
  RecipientUnavailableError,
  type Recipient,
  type RecipientDirectory,
} from './recipient-directory';

/**
 * Addresses from Firebase Auth. One fresh `getUser` call gives the address, whether it's verified
 * and the name, so a User who has just verified their email is found verified.
 */
export class FirebaseRecipientDirectory implements RecipientDirectory {
  constructor(private readonly auth: Pick<Auth, 'getUser'>) {}

  async find(uid: UserId): Promise<Recipient | undefined> {
    let user;
    try {
      user = await this.auth.getUser(uid);
    } catch (error) {
      if ((error as { code?: unknown }).code === 'auth/user-not-found') return undefined;
      throw new RecipientUnavailableError({ cause: error });
    }
    if (user.email === undefined || user.email === '') return undefined;
    return {
      address: user.email,
      verified: user.emailVerified,
      ...(user.displayName !== undefined && { displayName: user.displayName }),
    };
  }
}
