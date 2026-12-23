import { describe, expect, it } from 'vitest';
import { describeMachineTable } from '../../../test-support/machine-harness';
import { ACTIVE_ASSIGNMENT_STATES, ASSIGNMENT_MACHINE, PAID_ASSIGNMENT_STATES } from './index';

describeMachineTable('ReviewAssignment machine table', ASSIGNMENT_MACHINE, {
  states: [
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
  ],
  events: [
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
  ],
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
  rows: [
    { from: 'invited', event: 'commit', to: 'committed', actors: ['reviewer'] },
    { from: 'invited', event: 'join-review', to: 'reviewing', actors: ['reviewer'] },
    { from: 'invited', event: 'stand-by', to: 'standing-by', actors: ['reviewer'] },
    { from: 'invited', event: 'decline', to: 'declined', actors: ['reviewer'] },
    { from: 'invited', event: 'expire-invitation', to: 'invitation-expired', actors: ['system'] },
    { from: 'committed', event: 'start-review', to: 'reviewing', actors: ['system'] },
    { from: 'standing-by', event: 'activate', to: 'reviewing', actors: ['admin', 'system'] },
    { from: 'reviewing', event: 'submit', to: 'submitted', actors: ['reviewer'] },
    { from: 'reviewing', event: 'miss-deadline', to: 'removed', actors: ['system'] },
    { from: 'submitted', event: 'accept', to: 'accepted', actors: ['admin', 'system'] },
    { from: 'submitted', event: 'reject', to: 'rejected', actors: ['admin'] },
    { from: 'committed', event: 'step-down', to: 'stepped-down', actors: ['reviewer'] },
    { from: 'standing-by', event: 'step-down', to: 'stepped-down', actors: ['reviewer'] },
    { from: 'reviewing', event: 'step-down', to: 'stepped-down', actors: ['reviewer'] },
    { from: 'invited', event: 'release', to: 'released', actors: ['system'] },
    { from: 'committed', event: 'release', to: 'released', actors: ['system'] },
    { from: 'standing-by', event: 'release', to: 'released', actors: ['system'] },
    { from: 'reviewing', event: 'release-paid', to: 'released-paid', actors: ['system'] },
  ],
});

describe('assignment constants', () => {
  it('active and paid states', () => {
    expect([...ACTIVE_ASSIGNMENT_STATES].sort()).toEqual(['committed', 'reviewing', 'standing-by']);
    expect([...PAID_ASSIGNMENT_STATES].sort()).toEqual(['accepted', 'released-paid']);
  });
});
