import { describeMachineTable, type ExpectedRow } from '../../../test-support/machine-harness';
import { APPLICATION_MACHINE, type ApplicationEvent, type ApplicationStatus } from './index';

const OPEN: readonly ApplicationStatus[] = ['screening', 'qualified', 'in-review'];

const rows: ExpectedRow<ApplicationStatus, ApplicationEvent>[] = [
  { from: 'screening', event: 'pass', to: 'qualified', actors: ['professional'] },
  { from: 'screening', event: 'fail', to: 'screening-failed', actors: ['professional'] },
  { from: 'screening', event: 'expire', to: 'screening-failed', actors: ['system'] },
  { from: 'qualified', event: 'release-to-panel', to: 'in-review', actors: ['system'] },
  { from: 'in-review', event: 'shortlist', to: 'shortlisted', actors: ['system'] },
  { from: 'in-review', event: 'pass-over', to: 'not-shortlisted', actors: ['system'] },
  ...OPEN.map((from) => ({
    from,
    event: 'withdraw' as const,
    to: 'withdrawn' as const,
    actors: ['professional'] as const,
  })),
  ...OPEN.map((from) => ({
    from,
    event: 'void' as const,
    to: 'voided' as const,
    actors: ['system'] as const,
  })),
];

describeMachineTable('Application machine table', APPLICATION_MACHINE, {
  states: [
    'screening',
    'qualified',
    'in-review',
    'screening-failed',
    'shortlisted',
    'not-shortlisted',
    'withdrawn',
    'voided',
  ],
  events: [
    'pass',
    'fail',
    'expire',
    'release-to-panel',
    'shortlist',
    'pass-over',
    'withdraw',
    'void',
  ],
  terminal: ['screening-failed', 'shortlisted', 'not-shortlisted', 'withdrawn', 'voided'],
  rows,
});
