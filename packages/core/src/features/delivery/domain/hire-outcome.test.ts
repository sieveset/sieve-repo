import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import type { ApplicationId } from '../../../shared/domain';
import {
  expectActorNotAllowed,
  guardViolationsOf,
  validationIssuesOf,
} from '../../../test-support/assertions';
import { CLIENT, OTHER_CLIENT, PRO, USD, applicationId, at } from '../../../test-support/fixtures';
import { recordHireOutcome } from './index';

const ids = (...xs: string[]): ApplicationId[] => xs.map(applicationId);

describe('recordHireOutcome', () => {
  const delivered = jobIn('delivered');
  const base = {
    job: delivered,
    shortlistedApplicationIds: ids('a1', 'a2', 'a3'),
    hiredApplicationIds: ids('a2'),
    satisfaction: 5,
    compensation: USD(12_000_000),
    consentToResearch: true,
    unavailableWhenContacted: ids('a3'),
  };

  it('records the outcome for a delivered Job', () => {
    expect(recordHireOutcome(base, CLIENT, at(46))).toEqual({
      jobId: 'job-1',
      reportedAt: at(46),
      hiredApplicationIds: ids('a2'),
      satisfaction: 5,
      compensation: USD(12_000_000),
      consentToResearch: true,
      unavailableWhenContacted: ids('a3'),
    });
    expect(
      recordHireOutcome(
        {
          ...base,
          hiredApplicationIds: [],
          satisfaction: null,
          compensation: null,
          consentToResearch: false,
        },
        CLIENT,
        at(46),
      ).hiredApplicationIds,
    ).toEqual([]);
  });

  it('records which shortlisted candidates were unavailable when contacted', () => {
    expect(
      recordHireOutcome({ ...base, unavailableWhenContacted: [] }, CLIENT, at(46))
        .unavailableWhenContacted,
    ).toEqual([]);
    expect(
      validationIssuesOf(() =>
        recordHireOutcome(
          { ...base, unavailableWhenContacted: ids('a1', 'a1', 'a9') },
          CLIENT,
          at(46),
        ),
      ),
    ).toEqual(['unavailableWhenContacted:not-shortlisted', 'unavailableWhenContacted:duplicate']);
  });

  it('owner client only; delivered only', () => {
    expectActorNotAllowed(() => recordHireOutcome(base, OTHER_CLIENT, at(46)), 'not-owner');
    expectActorNotAllowed(() => recordHireOutcome(base, PRO, at(46)), 'actor-kind');
    expect(
      guardViolationsOf(() =>
        recordHireOutcome({ ...base, job: jobIn('in-review') }, CLIENT, at(46)),
      ),
    ).toEqual(['job-not-delivered']);
  });

  it('validates the report', () => {
    expect(
      validationIssuesOf(() =>
        recordHireOutcome(
          {
            ...base,
            hiredApplicationIds: ids('a2', 'a2', 'a9'),
            satisfaction: 6,
            compensation: USD(0),
            consentToResearch: false,
          },
          CLIENT,
          at(46),
        ),
      ),
    ).toEqual([
      'hiredApplicationIds:not-shortlisted',
      'hiredApplicationIds:duplicate',
      'satisfaction:out-of-range',
      'compensation:requires-consent',
      'compensation:not-positive',
    ]);
    expect(
      validationIssuesOf(() => recordHireOutcome({ ...base, satisfaction: 2.5 }, CLIENT, at(46))),
    ).toEqual(['satisfaction:out-of-range']);
    expect(
      validationIssuesOf(() => recordHireOutcome({ ...base, satisfaction: 0 }, CLIENT, at(46))),
    ).toEqual(['satisfaction:out-of-range']);
  });
});
