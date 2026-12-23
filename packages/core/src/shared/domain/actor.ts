import { InvariantViolationError } from './errors';
import type { UserId } from './ids';

export const ACTOR_KINDS = ['client', 'professional', 'reviewer', 'admin', 'system'] as const;
export type ActorKind = (typeof ACTOR_KINDS)[number];

/**
 * Who is performing a command. Controllers build it from the verified Principal,
 * choosing the capacity they act in through an auth guard (`requireRole`, `requireAdmin`).
 * `userId` is null only for the system actor.
 */
export interface Actor {
  readonly kind: ActorKind;
  readonly userId: UserId | null;
}

export const SYSTEM_ACTOR: Actor = { kind: 'system', userId: null };

/** The acting user's id. InvariantViolationError 'actor-without-user' for the system actor (or a malformed one). */
export function requireUserId(actor: Actor): UserId {
  if (actor.userId === null) {
    throw new InvariantViolationError('actor-without-user');
  }
  return actor.userId;
}

export function clientActor(userId: UserId): Actor {
  return { kind: 'client', userId };
}

export function professionalActor(userId: UserId): Actor {
  return { kind: 'professional', userId };
}

export function reviewerActor(userId: UserId): Actor {
  return { kind: 'reviewer', userId };
}

export function adminActor(userId: UserId): Actor {
  return { kind: 'admin', userId };
}
