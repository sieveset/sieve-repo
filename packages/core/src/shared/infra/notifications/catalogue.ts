import type { UserId } from '../../domain';

/**
 * The Notifications Sieve sends (CONTEXT.md): each tells one User about one event. An entry carries
 * the ids that make it one event, plus any non-personal display data its wording needs. Never the
 * recipient's address or name: the adapter looks those up at send time. Each feature issue adds its
 * own kinds.
 */
export type Notification = ReviewerAdmitted | ReviewerTurnedDown;

export type NotificationKind = Notification['kind'];

/** An Admin admitted the User as a Reviewer (Reviewer Admission). */
export interface ReviewerAdmitted {
  readonly kind: 'reviewer-admitted';
  readonly to: UserId;
  readonly decisionId: string;
}

/** An Admin turned down the User's request to become a Reviewer (Reviewer Admission). */
export interface ReviewerTurnedDown {
  readonly kind: 'reviewer-turned-down';
  readonly to: UserId;
  readonly decisionId: string;
}

/**
 * What makes a Notification one event, for its kind: two entries with the same kind, identity and
 * recipient are the same Notification, sent at most once. Display data never counts, so a changed
 * Job title can't cause a second send.
 */
export function notificationIdentity(notification: Notification): string {
  switch (notification.kind) {
    case 'reviewer-admitted':
    case 'reviewer-turned-down':
      return notification.decisionId;
  }
}
