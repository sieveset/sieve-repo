import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { CLIENT_ID, REVIEWER_ID, ROLE_FSD, ROLE_ML, at } from '../../../test-support/fixtures';
import {
  checkReviewerEligibility,
  type ReviewerEligibilityInput,
  type ReviewerProfile,
} from './index';
import type { VolunteerAgreement } from './index';

const REVIEWER: ReviewerProfile = {
  userId: REVIEWER_ID,
  active: true,
  qualifications: [{ roleId: ROLE_FSD, tier: 'standard' }],
  conflictClientIds: [],
  volunteerAgreement: null,
};

const input = (overrides: Partial<ReviewerEligibilityInput> = {}): ReviewerEligibilityInput => ({
  reviewer: REVIEWER,
  job: jobIn('accepting-applications'),
  activeAssignmentCount: 0,
  maxActiveEvaluations: 2,
  hasAppliedToJob: false,
  hasPriorAssignmentOnJob: false,
  ...overrides,
});

const AGREEMENT: VolunteerAgreement = {
  program: 'pilot',
  termsVersion: 'volunteer-terms-2026-11',
  agreedAt: at(0),
  recordedBy: 'reviewer',
  revokedAt: null,
};

const OPEN_JOB = jobIn('accepting-applications');

describe('checkReviewerEligibility', () => {
  it('eligible when every rule passes', () => {
    expect(checkReviewerEligibility(input())).toEqual({ eligible: true, reasons: [] });
    expect(checkReviewerEligibility(input({ activeAssignmentCount: 1 })).eligible).toBe(true);
  });

  it('senior qualification covers standard jobs; standard does not cover senior jobs', () => {
    const senior = { ...REVIEWER, qualifications: [{ roleId: ROLE_FSD, tier: 'senior' as const }] };
    expect(checkReviewerEligibility(input({ reviewer: senior })).eligible).toBe(true);
    const seniorJob = jobIn('accepting-applications', {
      pricing: {
        tier: 'senior',
        pricingVersion: 1,
        evaluationFee: { amountMinor: 1, currency: 'USD' },
        reviewerPayout: { amountMinor: 1, currency: 'USD' },
        waiver: null,
      },
    });
    expect(checkReviewerEligibility(input({ job: seniorJob })).reasons).toEqual(['tier-too-low']);
    expect(checkReviewerEligibility(input({ job: seniorJob, reviewer: senior })).eligible).toBe(
      true,
    );
  });

  it('reports every failed rule in order', () => {
    expect(
      checkReviewerEligibility(
        input({
          reviewer: {
            userId: CLIENT_ID,
            active: false,
            qualifications: [{ roleId: ROLE_ML, tier: 'senior' }],
            conflictClientIds: [CLIENT_ID],
            volunteerAgreement: null,
          },
          activeAssignmentCount: 2,
          hasAppliedToJob: true,
          hasPriorAssignmentOnJob: true,
        }),
      ).reasons,
    ).toEqual([
      'reviewer-inactive',
      'is-job-client',
      'not-qualified-for-role',
      'conflict-of-interest',
      'applied-to-job',
      'active-evaluation-limit',
      'previously-assigned-to-job',
    ]);
  });

  it('an unclassified job makes everyone ineligible', () => {
    expect(checkReviewerEligibility(input({ job: jobIn('submitted') })).reasons).toEqual([
      'job-not-classified',
    ]);
    expect(
      checkReviewerEligibility(input({ job: jobIn('draft', { roleId: null }) })).reasons,
    ).toEqual(['job-not-classified', 'not-qualified-for-role']);
    expect(
      checkReviewerEligibility(input({ job: jobIn('accepting-applications', { pricing: null }) }))
        .reasons,
    ).toEqual(['job-not-classified']);
  });
});

describe('Reviewer Eligibility ignores volunteering', () => {
  it('volunteering never affects Reviewer Eligibility', () => {
    const reviewer: ReviewerProfile = {
      userId: REVIEWER_ID,
      active: true,
      qualifications: [{ roleId: ROLE_FSD, tier: 'standard' }],
      conflictClientIds: [CLIENT_ID],
      volunteerAgreement: null,
    };
    const base = {
      job: OPEN_JOB,
      activeAssignmentCount: 2,
      maxActiveEvaluations: 2,
      hasAppliedToJob: false,
      hasPriorAssignmentOnJob: false,
    };
    expect(
      checkReviewerEligibility({
        ...base,
        reviewer: { ...reviewer, volunteerAgreement: AGREEMENT },
      }),
    ).toEqual(checkReviewerEligibility({ ...base, reviewer }));
  });
});
