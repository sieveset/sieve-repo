import { asUserId } from '../shared/domain';
import type { Notification, NotificationKind } from '../shared/infra/notifications';

/** One Notification of each kind, sent to `ada`. A new kind doesn't compile without an example. */
export const ONE_OF_EACH = {
  'reviewer-admitted': { kind: 'reviewer-admitted', to: asUserId('ada'), decisionId: 'decision-1' },
  'reviewer-turned-down': {
    kind: 'reviewer-turned-down',
    to: asUserId('ada'),
    decisionId: 'decision-2',
  },
} satisfies { readonly [K in NotificationKind]: Extract<Notification, { kind: K }> };

export const EVERY_NOTIFICATION: readonly Notification[] = Object.values(ONE_OF_EACH);
