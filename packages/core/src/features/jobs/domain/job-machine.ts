import { defineMachine } from '../../../shared/domain';

export const JOB_STATES = [
  'draft',
  'submitted',
  'rejected',
  'awaiting-payment',
  'accepting-applications',
  'pool-settling',
  'awaiting-client-decision',
  'in-review',
  'expanded-review',
  'escalated',
  'delivered',
  'cancelled',
] as const;
export type JobStatus = (typeof JOB_STATES)[number];

export const JOB_EVENTS = [
  'submit',
  'retract-submission',
  'return-to-draft',
  'approve',
  'reject',
  'revert-to-draft',
  'publish',
  'expire-unpaid',
  'close-intake',
  'start-panel',
  'extend',
  'request-decision',
  'proceed',
  'cancel',
  'resolve',
  'expand',
  'escalate',
  'approve-ranking',
  'select-trio',
  'grace-expired',
] as const;
export type JobEvent = (typeof JOB_EVENTS)[number];

/** States from which the `cancel` event is allowed (client, admin or system). */
export const JOB_CANCELLABLE_STATES = [
  'accepting-applications',
  'pool-settling',
  'awaiting-client-decision',
  'in-review',
  'expanded-review',
  'escalated',
] as const satisfies readonly JobStatus[];

export const JOB_MACHINE = defineMachine<JobStatus, JobEvent>({
  name: 'Job',
  states: JOB_STATES,
  events: JOB_EVENTS,
  terminal: ['rejected', 'delivered', 'cancelled'],
  transitions: [
    { from: ['draft'], event: 'submit', to: 'submitted', actors: ['client'] },
    { from: ['submitted'], event: 'retract-submission', to: 'draft', actors: ['client'] },
    { from: ['submitted'], event: 'return-to-draft', to: 'draft', actors: ['admin', 'system'] },
    { from: ['submitted'], event: 'approve', to: 'awaiting-payment', actors: ['admin', 'system'] },
    { from: ['submitted'], event: 'reject', to: 'rejected', actors: ['admin', 'system'] },
    { from: ['awaiting-payment'], event: 'revert-to-draft', to: 'draft', actors: ['client'] },
    {
      from: ['awaiting-payment'],
      event: 'publish',
      to: 'accepting-applications',
      actors: ['system'],
    },
    { from: ['awaiting-payment'], event: 'expire-unpaid', to: 'cancelled', actors: ['system'] },
    {
      from: ['accepting-applications'],
      event: 'close-intake',
      to: 'pool-settling',
      actors: ['system'],
    },
    {
      from: ['accepting-applications', 'pool-settling'],
      event: 'start-panel',
      to: 'in-review',
      actors: ['system'],
    },
    { from: ['pool-settling'], event: 'extend', to: 'accepting-applications', actors: ['system'] },
    {
      from: ['pool-settling'],
      event: 'request-decision',
      to: 'awaiting-client-decision',
      actors: ['system'],
    },
    { from: ['awaiting-client-decision'], event: 'proceed', to: 'in-review', actors: ['client'] },
    {
      from: JOB_CANCELLABLE_STATES,
      event: 'cancel',
      to: 'cancelled',
      actors: ['client', 'admin', 'system'],
    },
    {
      from: ['in-review', 'expanded-review'],
      event: 'resolve',
      to: 'delivered',
      actors: ['system'],
    },
    { from: ['in-review'], event: 'expand', to: 'expanded-review', actors: ['system'] },
    { from: ['expanded-review'], event: 'escalate', to: 'escalated', actors: ['system'] },
    { from: ['escalated'], event: 'approve-ranking', to: 'delivered', actors: ['admin'] },
    { from: ['escalated'], event: 'select-trio', to: 'delivered', actors: ['admin'] },
    { from: ['escalated'], event: 'grace-expired', to: 'delivered', actors: ['system'] },
  ],
});
