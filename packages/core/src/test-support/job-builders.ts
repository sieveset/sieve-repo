// Entity builders for the domain tests.
import { addDays, type Instant } from '../shared/domain';
import type { Job, JobStatus, PricingSchedule } from '../features/jobs/domain';
import { CLIENT_ID, POLICY, ROLE_FSD, T0, USD, jobId } from './fixtures';

export const PRICING: PricingSchedule = {
  version: 3,
  tiers: {
    standard: { evaluationFee: USD(99_500), reviewerPayout: USD(15_500) },
    senior: { evaluationFee: USD(132_000), reviewerPayout: USD(26_000) },
  },
  waiver: null,
};

const PAST_APPROVAL: readonly JobStatus[] = [
  'awaiting-payment',
  'accepting-applications',
  'pool-settling',
  'awaiting-client-decision',
  'in-review',
  'expanded-review',
  'escalated',
  'delivered',
  'cancelled',
];
const PAST_PUBLISH: readonly JobStatus[] = PAST_APPROVAL.filter((s) => s !== 'awaiting-payment');
const PAST_PANEL_START: readonly JobStatus[] = [
  'in-review',
  'expanded-review',
  'escalated',
  'delivered',
];

/** A draft whose wizard fields are complete (ready to submit). */
export function draftJob(overrides: Partial<Job> = {}): Job {
  return {
    id: jobId('job-1'),
    clientId: CLIENT_ID,
    status: 'draft',
    title: 'Senior full-stack engineer',
    description: 'Build and run our booking platform.',
    roleId: ROLE_FSD,
    skills: ['typescript', 'react'],
    budget: { kind: 'range', min: USD(4_000_000), max: USD(6_000_000) },
    openings: 1,
    startBy: null,
    requiredQualifications: [],
    suggestedQuestions: [],
    requestedTier: 'standard',
    classification: null,
    pricing: null,
    policy: null,
    intake: { passedCount: 0, runningCount: 0, heldCount: 0 },
    extensionUsed: false,
    expanded: false,
    disclosures: [],
    escalation: null,
    cancellation: null,
    returnNote: null,
    rejectionReason: null,
    createdAt: T0,
    updatedAt: T0,
    submittedAt: null,
    approvedAt: null,
    publishedAt: null,
    applicationsCloseAt: null,
    intakeClosedAt: null,
    clientDecisionDueAt: null,
    panelStartedAt: null,
    expandedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    rejectedAt: null,
    ...overrides,
  };
}

/**
 * A Job in `status` with plausible pipeline facts: approved at T0, published at T0,
 * applicationsCloseAt = T0 + 7d, panel started at T0 + 8d with 6 passed Applications.
 */
export function jobIn(status: JobStatus, overrides: Partial<Job> = {}): Job {
  const approved = PAST_APPROVAL.includes(status);
  const published = PAST_PUBLISH.includes(status);
  const panel = PAST_PANEL_START.includes(status);
  const closeAt: Instant = addDays(T0, POLICY.applicationWindowDays);
  return draftJob({
    status,
    submittedAt: status === 'draft' ? null : T0,
    classification: approved
      ? {
          proposedRoleId: ROLE_FSD,
          proposedTier: 'standard',
          finalRoleId: ROLE_FSD,
          minimumTier: 'standard',
          decidedBy: 'admin',
          deciderUserId: null,
          method: 'manual',
          confidence: null,
          reason: null,
          approvedQuestionIds: [],
          decidedAt: T0,
        }
      : null,
    pricing: approved
      ? {
          tier: 'standard',
          pricingVersion: PRICING.version,
          evaluationFee: PRICING.tiers.standard.evaluationFee,
          reviewerPayout: PRICING.tiers.standard.reviewerPayout,
          waiver: PRICING.waiver,
        }
      : null,
    policy: approved ? POLICY : null,
    approvedAt: approved ? T0 : null,
    publishedAt: published ? T0 : null,
    applicationsCloseAt: published ? closeAt : null,
    intakeClosedAt: published && status !== 'accepting-applications' ? closeAt : null,
    panelStartedAt: panel ? addDays(T0, 8) : null,
    intake: { passedCount: panel ? 6 : 0, runningCount: 0, heldCount: 0 },
    expanded: status === 'expanded-review',
    expandedAt: status === 'expanded-review' ? addDays(T0, 11) : null,
    ...overrides,
  });
}
