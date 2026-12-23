import { adminActor, type Actor, type Role, type UserId } from '../../domain';
import { ForbiddenError, UnauthenticatedError } from './errors';
import type { Principal } from './principal';

/** Identity only: anyone signed in, whatever their Roles and whether or not their email is verified. */
export function requireUser(principal: Principal | null): Principal {
  if (principal === null) throw new UnauthenticatedError();
  return principal;
}

/** The Actor for a User acting in `role`: they must hold it, and have a verified email. */
export function requireRole(principal: Principal | null, role: Role): Actor {
  const user = requireUser(principal);
  return { kind: role, userId: requireCapacity(user, user.roles.includes(role)) };
}

/** The admin Actor: the User must hold the `admin` claim, and have a verified email. */
export function requireAdmin(principal: Principal | null): Actor {
  const user = requireUser(principal);
  return adminActor(requireCapacity(user, user.isAdmin));
}

/** The capacity is checked first: verifying an email wouldn't help someone who lacks it. */
function requireCapacity(user: Principal, held: boolean): UserId {
  if (!held) throw new ForbiddenError('forbidden');
  if (!user.emailVerified) throw new ForbiddenError('email-unverified');
  return user.uid;
}
