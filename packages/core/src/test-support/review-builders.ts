// Entity builders for the domain tests.
import { addDays, addHours, type UserId } from '../shared/domain';
import type {
  AssignmentStatus,
  Score,
  Review,
  ReviewAssignment,
  Rubric,
} from '../features/reviews/domain';
import {
  POLICY,
  REVIEWER_ID,
  ROLE_FSD,
  T0,
  applicationId,
  assignmentId,
  jobId,
  questionVersionId,
  evidencePackageId,
} from './fixtures';

const COMMITTED_OR_LATER: readonly AssignmentStatus[] = [
  'committed',
  'standing-by',
  'reviewing',
  'submitted',
  'accepted',
  'rejected',
  'removed',
  'stepped-down',
  'released-paid',
];

/** A panelist Review Assignment of rev-1 on job-1 in `status`, invited at T0. */
export function assignmentIn(
  status: AssignmentStatus,
  overrides: Partial<ReviewAssignment> = {},
): ReviewAssignment {
  const reviewing = [
    'reviewing',
    'submitted',
    'accepted',
    'rejected',
    'removed',
    'released-paid',
  ].includes(status);
  return {
    id: assignmentId('asg-1'),
    jobId: jobId('job-1'),
    reviewerId: REVIEWER_ID,
    position: status === 'standing-by' ? 'standby' : 'panelist',
    status,
    payoutWaived: false,
    assignedBy: 'admin',
    assignedByUserId: null,
    invitedAt: T0,
    respondBy: addHours(T0, POLICY.acceptanceWindowHours),
    committedAt: COMMITTED_OR_LATER.includes(status) ? T0 : null,
    reviewStartedAt: reviewing ? addDays(T0, 8) : null,
    reviewDueAt: reviewing ? addHours(addDays(T0, 8), POLICY.reviewDeadlineHours) : null,
    submittedAt: ['submitted', 'accepted', 'rejected'].includes(status) ? addDays(T0, 9) : null,
    acceptedAt: null,
    acceptedBy: null,
    rejectedAt: null,
    rejectionReason: null,
    declinedAt: null,
    invitationExpiredAt: null,
    removedAt: null,
    steppedDownAt: null,
    stepDownReason: null,
    releasedAt: null,
    updatedAt: T0,
    ...overrides,
  };
}

/** An 8-question rubric for ROLE_FSD (question versions q1..q8, displayOrder 1..8). */
export const RUBRIC: Rubric = {
  roleId: ROLE_FSD,
  roleVersion: 1,
  questions: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    questionVersionId: questionVersionId(`q${String(n)}`),
    questionId: `FSD-0${String(n)}`,
    competency: `Competency ${String(n)}`,
    displayOrder: n,
  })),
};

/** A Review by `reviewerId` of `applicationId` with the 8 given scores (q1..q8 order). */
export function makeReview(
  reviewerId: UserId,
  application: string,
  scores: readonly Score[],
): Review {
  return {
    assignmentId: assignmentId(`asg-${reviewerId}`),
    reviewerId,
    jobId: jobId('job-1'),
    applicationId: applicationId(application),
    roleId: ROLE_FSD,
    roleVersion: 1,
    evidencePackageId: evidencePackageId(`ep-${application}`),
    responses: scores.map((score, index) => ({
      questionVersionId: questionVersionId(`q${String(index + 1)}`),
      score,
      justification: 'The evidence package supports this score.',
    })),
    submittedAt: T0,
  };
}

/** Eight identical scores. */
export function uniform(score: Score): readonly Score[] {
  return [score, score, score, score, score, score, score, score];
}
