import type { Role, UserId } from '../../domain';

/**
 * The verified identity behind one server request, resolved from the session cookie and never from
 * anything else the browser sends. A guard turns it into the Actor for a command.
 */
export interface Principal {
  readonly uid: UserId;
  /** The Roles recorded on the User. Never includes admin: see `isAdmin`. */
  readonly roles: readonly Role[];
  /** Holds the `admin` custom claim. */
  readonly isAdmin: boolean;
  readonly emailVerified: boolean;
}
