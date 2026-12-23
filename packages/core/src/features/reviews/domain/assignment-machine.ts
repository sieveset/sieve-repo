import { defineMachine } from '../../../shared/domain';

export const ASSIGNMENT_STATES = [
  'invited',
  'committed',
  'standing-by',
  'reviewing',
  'submitted',
  'declined',
  'invitation-expired',
  'stepped-down',
  'removed',
  'rejected',
  'accepted',
  'released',
  'released-paid',
] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATES)[number];

export const ASSIGNMENT_EVENTS = [
  'commit',
  'join-review',
  'stand-by',
  'decline',
  'expire-invitation',
  'start-review',
  'activate',
  'submit',
  'miss-deadline',
  'accept',
  'reject',
  'step-down',
  'release',
  'release-paid',
] as const;
export type AssignmentEvent = (typeof ASSIGNMENT_EVENTS)[number];

export const ASSIGNMENT_MACHINE = defineMachine<AssignmentStatus, AssignmentEvent>({
  name: 'ReviewAssignment',
  states: ASSIGNMENT_STATES,
  events: ASSIGNMENT_EVENTS,
  terminal: [
    'declined',
    'invitation-expired',
    'stepped-down',
    'removed',
    'rejected',
    'accepted',
    'released',
    'released-paid',
  ],
  transitions: [
    { from: ['invited'], event: 'commit', to: 'committed', actors: ['reviewer'] },
    { from: ['invited'], event: 'join-review', to: 'reviewing', actors: ['reviewer'] },
    { from: ['invited'], event: 'stand-by', to: 'standing-by', actors: ['reviewer'] },
    { from: ['invited'], event: 'decline', to: 'declined', actors: ['reviewer'] },
    { from: ['invited'], event: 'expire-invitation', to: 'invitation-expired', actors: ['system'] },
    { from: ['committed'], event: 'start-review', to: 'reviewing', actors: ['system'] },
    { from: ['standing-by'], event: 'activate', to: 'reviewing', actors: ['admin', 'system'] },
    { from: ['reviewing'], event: 'submit', to: 'submitted', actors: ['reviewer'] },
    { from: ['reviewing'], event: 'miss-deadline', to: 'removed', actors: ['system'] },
    { from: ['submitted'], event: 'accept', to: 'accepted', actors: ['admin', 'system'] },
    { from: ['submitted'], event: 'reject', to: 'rejected', actors: ['admin'] },
    {
      from: ['committed', 'standing-by', 'reviewing'],
      event: 'step-down',
      to: 'stepped-down',
      actors: ['reviewer'],
    },
    {
      from: ['invited', 'committed', 'standing-by'],
      event: 'release',
      to: 'released',
      actors: ['system'],
    },
    { from: ['reviewing'], event: 'release-paid', to: 'released-paid', actors: ['system'] },
  ],
});

/** Active evaluations count toward the Reviewer's maxActiveEvaluations limit. */
export const ACTIVE_ASSIGNMENT_STATES = [
  'committed',
  'standing-by',
  'reviewing',
] as const satisfies readonly AssignmentStatus[];

/** Only these final states are paid (one posting each). */
export const PAID_ASSIGNMENT_STATES = [
  'accepted',
  'released-paid',
] as const satisfies readonly AssignmentStatus[];
