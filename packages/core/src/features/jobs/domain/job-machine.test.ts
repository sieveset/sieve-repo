import { describeMachineTable, type ExpectedRow } from '../../../test-support/machine-harness';
import { JOB_CANCELLABLE_STATES, JOB_MACHINE, type JobEvent, type JobStatus } from './index';
import { describe, expect, it } from 'vitest';

const CANCELLABLE: readonly JobStatus[] = [
  'accepting-applications',
  'pool-settling',
  'awaiting-client-decision',
  'in-review',
  'expanded-review',
  'escalated',
];

const rows: ExpectedRow<JobStatus, JobEvent>[] = [
  { from: 'draft', event: 'submit', to: 'submitted', actors: ['client'] },
  { from: 'submitted', event: 'retract-submission', to: 'draft', actors: ['client'] },
  { from: 'submitted', event: 'return-to-draft', to: 'draft', actors: ['admin', 'system'] },
  { from: 'submitted', event: 'approve', to: 'awaiting-payment', actors: ['admin', 'system'] },
  { from: 'submitted', event: 'reject', to: 'rejected', actors: ['admin', 'system'] },
  { from: 'awaiting-payment', event: 'revert-to-draft', to: 'draft', actors: ['client'] },
  { from: 'awaiting-payment', event: 'publish', to: 'accepting-applications', actors: ['system'] },
  { from: 'awaiting-payment', event: 'expire-unpaid', to: 'cancelled', actors: ['system'] },
  {
    from: 'accepting-applications',
    event: 'close-intake',
    to: 'pool-settling',
    actors: ['system'],
  },
  { from: 'accepting-applications', event: 'start-panel', to: 'in-review', actors: ['system'] },
  { from: 'pool-settling', event: 'start-panel', to: 'in-review', actors: ['system'] },
  { from: 'pool-settling', event: 'extend', to: 'accepting-applications', actors: ['system'] },
  {
    from: 'pool-settling',
    event: 'request-decision',
    to: 'awaiting-client-decision',
    actors: ['system'],
  },
  { from: 'awaiting-client-decision', event: 'proceed', to: 'in-review', actors: ['client'] },
  ...CANCELLABLE.map((from) => ({
    from,
    event: 'cancel' as const,
    to: 'cancelled' as const,
    actors: ['client', 'admin', 'system'] as const,
  })),
  { from: 'in-review', event: 'resolve', to: 'delivered', actors: ['system'] },
  { from: 'expanded-review', event: 'resolve', to: 'delivered', actors: ['system'] },
  { from: 'in-review', event: 'expand', to: 'expanded-review', actors: ['system'] },
  { from: 'expanded-review', event: 'escalate', to: 'escalated', actors: ['system'] },
  { from: 'escalated', event: 'approve-ranking', to: 'delivered', actors: ['admin'] },
  { from: 'escalated', event: 'select-trio', to: 'delivered', actors: ['admin'] },
  { from: 'escalated', event: 'grace-expired', to: 'delivered', actors: ['system'] },
];

describeMachineTable('Job machine table', JOB_MACHINE, {
  states: [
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
  ],
  events: [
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
  ],
  terminal: ['rejected', 'delivered', 'cancelled'],
  rows,
});

describe('Job machine constants', () => {
  it('JOB_CANCELLABLE_STATES', () => {
    expect([...JOB_CANCELLABLE_STATES].sort()).toEqual([...CANCELLABLE].sort());
  });
  it('a second Expansion is structurally impossible (expand only from in-review)', () => {
    const froms = JOB_MACHINE.transitions
      .filter((r) => r.event === 'expand')
      .flatMap((r) => r.from);
    expect(froms).toEqual(['in-review']);
    const intoExpanded = JOB_MACHINE.transitions
      .filter((r) => r.to === 'expanded-review')
      .flatMap((r) => r.from);
    expect(intoExpanded).toEqual(['in-review']);
  });
});
