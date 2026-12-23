import { defineMachine } from '../../../shared/domain';

export const APPLICATION_STATES = [
  'screening',
  'qualified',
  'in-review',
  'screening-failed',
  'shortlisted',
  'not-shortlisted',
  'withdrawn',
  'voided',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATES)[number];

export const APPLICATION_EVENTS = [
  'pass',
  'fail',
  'expire',
  'release-to-panel',
  'shortlist',
  'pass-over',
  'withdraw',
  'void',
] as const;
export type ApplicationEvent = (typeof APPLICATION_EVENTS)[number];

/** Non-terminal states from which the Professional may withdraw and the system may void. */
export const APPLICATION_OPEN_STATES = [
  'screening',
  'qualified',
  'in-review',
] as const satisfies readonly ApplicationStatus[];

export const APPLICATION_MACHINE = defineMachine<ApplicationStatus, ApplicationEvent>({
  name: 'Application',
  states: APPLICATION_STATES,
  events: APPLICATION_EVENTS,
  terminal: ['screening-failed', 'shortlisted', 'not-shortlisted', 'withdrawn', 'voided'],
  transitions: [
    { from: ['screening'], event: 'pass', to: 'qualified', actors: ['professional'] },
    { from: ['screening'], event: 'fail', to: 'screening-failed', actors: ['professional'] },
    { from: ['screening'], event: 'expire', to: 'screening-failed', actors: ['system'] },
    { from: ['qualified'], event: 'release-to-panel', to: 'in-review', actors: ['system'] },
    { from: ['in-review'], event: 'shortlist', to: 'shortlisted', actors: ['system'] },
    { from: ['in-review'], event: 'pass-over', to: 'not-shortlisted', actors: ['system'] },
    { from: APPLICATION_OPEN_STATES, event: 'withdraw', to: 'withdrawn', actors: ['professional'] },
    { from: APPLICATION_OPEN_STATES, event: 'void', to: 'voided', actors: ['system'] },
  ],
});
