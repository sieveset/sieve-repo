import type { RoleId, UserId } from '../../../shared/domain';
import { isTierAtLeast, type Job, type PanelTier } from '../../jobs/domain';
import type { VolunteerAgreement } from './volunteer';

export interface ReviewerQualification {
  readonly roleId: RoleId;
  /** The highest Panel Tier this Reviewer may sit on for this role. */
  readonly tier: PanelTier;
}

/** The reviewer-specific facts eligibility needs (built by the users feature from the users doc). */
export interface ReviewerProfile {
  readonly userId: UserId;
  readonly active: boolean;
  readonly qualifications: readonly ReviewerQualification[];
  /** Clients this Reviewer declared a conflict of interest with. */
  readonly conflictClientIds: readonly UserId[];
  /** Consent to review unpaid (D34). Never affects eligibility. */
  readonly volunteerAgreement: VolunteerAgreement | null;
}

export type ReviewerIneligibilityReason =
  | 'job-not-classified'
  | 'reviewer-inactive'
  | 'is-job-client'
  | 'not-qualified-for-role'
  | 'tier-too-low'
  | 'conflict-of-interest'
  | 'applied-to-job'
  | 'active-evaluation-limit'
  | 'previously-assigned-to-job';

export interface ReviewerEligibilityInput {
  readonly reviewer: ReviewerProfile;
  readonly job: Job;
  /** Assignments of this Reviewer (any Job) in committed | standing-by | reviewing. */
  readonly activeAssignmentCount: number;
  /** Live platform setting. */
  readonly maxActiveEvaluations: number;
  /** True if the Reviewer has an Application (any status) on this Job. */
  readonly hasAppliedToJob: boolean;
  /** True if the Reviewer ever had a Review Assignment (any status) on this Job. */
  readonly hasPriorAssignmentOnJob: boolean;
}

export interface ReviewerEligibilityResult {
  readonly eligible: boolean;
  /** Every failed rule, in the order listed in ReviewerIneligibilityReason. */
  readonly reasons: readonly ReviewerIneligibilityReason[];
}

/** Reviewer Eligibility (D8). Returns data; never throws. */
export function checkReviewerEligibility(
  input: ReviewerEligibilityInput,
): ReviewerEligibilityResult {
  const { reviewer, job } = input;
  const reasons: ReviewerIneligibilityReason[] = [];
  if (job.roleId === null || job.pricing === null) {
    reasons.push('job-not-classified');
  }
  if (!reviewer.active) {
    reasons.push('reviewer-inactive');
  }
  if (reviewer.userId === job.clientId) {
    reasons.push('is-job-client');
  }
  const qualification = reviewer.qualifications.find((q) => q.roleId === job.roleId);
  if (qualification === undefined) {
    reasons.push('not-qualified-for-role');
  } else if (job.pricing !== null && !isTierAtLeast(qualification.tier, job.pricing.tier)) {
    reasons.push('tier-too-low');
  }
  if (reviewer.conflictClientIds.includes(job.clientId)) {
    reasons.push('conflict-of-interest');
  }
  if (input.hasAppliedToJob) {
    reasons.push('applied-to-job');
  }
  if (input.activeAssignmentCount >= input.maxActiveEvaluations) {
    reasons.push('active-evaluation-limit');
  }
  if (input.hasPriorAssignmentOnJob) {
    reasons.push('previously-assigned-to-job');
  }
  return { eligible: reasons.length === 0, reasons };
}
