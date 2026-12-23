import {
  GuardViolationError,
  InvariantViolationError,
  addHours,
  assertCommandActor,
  assertOwner,
  assertTransition,
  isAfter,
  isAtOrAfter,
  isBlank,
  throwIfIssues,
  type Actor,
  type Instant,
  type Money,
  type ReviewAssignmentId,
  type UserId,
} from '../../../shared/domain';
import { requirePolicy, requirePricing, type Job, type JobStatus } from '../../jobs/domain';
import type { PanelPosition, ReviewAssignment } from './assignment';
import {
  ACTIVE_ASSIGNMENT_STATES,
  ASSIGNMENT_MACHINE,
  PAID_ASSIGNMENT_STATES,
  type AssignmentEvent,
} from './assignment-machine';
import type { ValidatedReviewSet } from './review';
import type { ReviewerEligibilityResult } from './reviewer';
import { isVolunteerAgreementActive, type VolunteerAgreement } from './volunteer';

function assertAssignmentOwner(a: ReviewAssignment, event: AssignmentEvent, actor: Actor): void {
  assertOwner(actor.userId === a.reviewerId, ASSIGNMENT_MACHINE, event, actor);
}

/** Job states in which Reviewers may be invited. */
export const STAFFABLE_JOB_STATES = [
  'accepting-applications',
  'pool-settling',
  'awaiting-client-decision',
  'in-review',
  'expanded-review',
] as const satisfies readonly JobStatus[];

/**
 * Creates a Review Assignment in 'invited' (admin or system). respondBy = now + acceptanceWindowHours.
 * `payoutWaived` is frozen from the Reviewer's Volunteer Agreement active at `now` (D34): Sieve's offer
 * is the terms, so a later revocation never changes this Assignment.
 * ActorNotAllowedError (command 'invite', reason 'actor-kind') unless admin or system.
 * GuardViolationError (together):
 * 'job-not-staffable', 'reviewer-not-eligible', 'expansion-not-active' (position 'expansion' requires
 * the Job to be in expanded-review).
 */
export function inviteReviewer(
  input: {
    readonly id: ReviewAssignmentId;
    readonly job: Job;
    readonly reviewerId: UserId;
    readonly position: PanelPosition;
    readonly eligibility: ReviewerEligibilityResult;
    readonly volunteerAgreement: VolunteerAgreement | null;
  },
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  assertCommandActor(ASSIGNMENT_MACHINE, 'invite', actor, ['admin', 'system']);
  const { job } = input;
  const violations: string[] = [];
  if (!(STAFFABLE_JOB_STATES as readonly string[]).includes(job.status)) {
    violations.push('job-not-staffable');
  }
  if (!input.eligibility.eligible) {
    violations.push('reviewer-not-eligible');
  }
  if (input.position === 'expansion' && job.status !== 'expanded-review') {
    violations.push('expansion-not-active');
  }
  if (violations.length > 0) {
    throw new GuardViolationError(violations);
  }
  const policy = requirePolicy(job);
  return {
    id: input.id,
    jobId: job.id,
    reviewerId: input.reviewerId,
    position: input.position,
    status: 'invited',
    payoutWaived: isVolunteerAgreementActive(input.volunteerAgreement, now),
    assignedBy: actor.kind,
    assignedByUserId: actor.userId,
    invitedAt: now,
    respondBy: addHours(now, policy.acceptanceWindowHours),
    committedAt: null,
    reviewStartedAt: null,
    reviewDueAt: null,
    submittedAt: null,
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
    updatedAt: now,
  };
}

/**
 * The invited Reviewer accepts (reviewer owner). Guard 'invitation-expired' when now > respondBy.
 * - position 'standby'                          → 'stand-by'   → standing-by
 * - position 'panelist' and Panel Start not yet → 'commit'     → committed
 * - otherwise (Panel Start happened)            → 'join-review' → reviewing, reviewDueAt = now + reviewDeadlineHours
 * InvariantViolationError 'job-mismatch' if job.id !== assignment.jobId.
 */
export function acceptInvitation(
  a: ReviewAssignment,
  job: Job,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  if (job.id !== a.jobId) {
    throw new InvariantViolationError('job-mismatch');
  }
  const event: AssignmentEvent =
    a.position === 'standby'
      ? 'stand-by'
      : a.position === 'panelist' && job.panelStartedAt === null
        ? 'commit'
        : 'join-review';
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, event, actor);
  assertAssignmentOwner(a, event, actor);
  if (isAfter(now, a.respondBy)) {
    throw new GuardViolationError(['invitation-expired']);
  }
  if (event === 'join-review') {
    const policy = requirePolicy(job);
    return {
      ...a,
      status: to,
      committedAt: now,
      reviewStartedAt: now,
      reviewDueAt: addHours(now, policy.reviewDeadlineHours),
      updatedAt: now,
    };
  }
  return { ...a, status: to, committedAt: now, updatedAt: now };
}

/** invited → declined (reviewer owner). Never counted against the Reviewer. */
export function declineInvitation(
  a: ReviewAssignment,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'decline', actor);
  assertAssignmentOwner(a, 'decline', actor);
  return { ...a, status: to, declinedAt: now, updatedAt: now };
}

/** invited → invitation-expired (system) once now > respondBy (guard 'invitation-still-open'). */
export function expireInvitation(
  a: ReviewAssignment,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'expire-invitation', actor);
  if (!isAfter(now, a.respondBy)) {
    throw new GuardViolationError(['invitation-still-open']);
  }
  return { ...a, status: to, invitationExpiredAt: now, updatedAt: now };
}

/**
 * committed → reviewing (system) at Panel Start. reviewStartedAt = job.panelStartedAt,
 * reviewDueAt = job.panelStartedAt + reviewDeadlineHours. Guard 'panel-not-started'.
 */
export function startReview(
  a: ReviewAssignment,
  job: Job,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'start-review', actor);
  if (job.panelStartedAt === null) {
    throw new GuardViolationError(['panel-not-started']);
  }
  const policy = requirePolicy(job);
  return {
    ...a,
    status: to,
    reviewStartedAt: job.panelStartedAt,
    reviewDueAt: addHours(job.panelStartedAt, policy.reviewDeadlineHours),
    updatedAt: now,
  };
}

/**
 * standing-by → reviewing (admin or system): the standby replaces a panelist ('panelist') or becomes
 * the first expansion reviewer ('expansion'). Fresh reviewDueAt = now + reviewDeadlineHours.
 * Guards: 'panel-not-started'; 'expansion-not-active' (as 'expansion' requires expanded-review).
 */
export function activateStandby(
  a: ReviewAssignment,
  job: Job,
  input: { readonly as: 'panelist' | 'expansion' },
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'activate', actor);
  if (job.panelStartedAt === null) {
    throw new GuardViolationError(['panel-not-started']);
  }
  if (input.as === 'expansion' && job.status !== 'expanded-review') {
    throw new GuardViolationError(['expansion-not-active']);
  }
  const policy = requirePolicy(job);
  return {
    ...a,
    status: to,
    position: input.as,
    reviewStartedAt: now,
    reviewDueAt: addHours(now, policy.reviewDeadlineHours),
    updatedAt: now,
  };
}

function requireDueAt(a: ReviewAssignment): Instant {
  if (a.reviewDueAt === null) {
    throw new InvariantViolationError('review-due-at-missing');
  }
  return a.reviewDueAt;
}

/**
 * reviewing → submitted (reviewer owner). Requires a ValidatedReviewSet for THIS assignment
 * (InvariantViolationError 'review-set-mismatch'). Guard 'review-deadline-passed' when now > reviewDueAt
 * (enforced here, independent of when the sweep runs).
 */
export function submitAssignment(
  a: ReviewAssignment,
  reviewSet: ValidatedReviewSet,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'submit', actor);
  assertAssignmentOwner(a, 'submit', actor);
  if (reviewSet.assignmentId !== a.id) {
    throw new InvariantViolationError('review-set-mismatch');
  }
  if (isAfter(now, requireDueAt(a))) {
    throw new GuardViolationError(['review-deadline-passed']);
  }
  return { ...a, status: to, submittedAt: now, updatedAt: now };
}

/** reviewing → removed (system) once now > reviewDueAt (guard 'deadline-not-passed'). Counts as a missed deadline. */
export function missDeadline(a: ReviewAssignment, actor: Actor, now: Instant): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'miss-deadline', actor);
  if (!isAfter(now, requireDueAt(a))) {
    throw new GuardViolationError(['deadline-not-passed']);
  }
  return { ...a, status: to, removedAt: now, updatedAt: now };
}

/**
 * submitted → accepted (Review Acceptance). Admin may accept any time. System may accept when the
 * Job's reviewAcceptance is 'auto', when the Job is cancelled, or (manual mode) once
 * now >= submittedAt + acceptanceReviewHours; otherwise guard 'manual-review-pending'.
 * Being accepted triggers the Reviewer's pay posting (by the service).
 */
export function acceptReview(
  a: ReviewAssignment,
  job: Job,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'accept', actor);
  if (actor.kind === 'system' && job.status !== 'cancelled') {
    const policy = requirePolicy(job);
    if (policy.reviewAcceptance === 'manual') {
      if (a.submittedAt === null) {
        throw new InvariantViolationError('submitted-at-missing');
      }
      if (!isAtOrAfter(now, addHours(a.submittedAt, policy.acceptanceReviewHours))) {
        throw new GuardViolationError(['manual-review-pending']);
      }
    }
  }
  return {
    ...a,
    status: to,
    acceptedAt: now,
    acceptedBy: actor.kind === 'admin' ? 'admin' : 'system',
    updatedAt: now,
  };
}

/** submitted → rejected (admin) with a required reason (ValidationError reason:required). Unpaid. */
export function rejectReview(
  a: ReviewAssignment,
  input: { readonly reason: string },
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'reject', actor);
  throwIfIssues(isBlank(input.reason) ? [{ path: 'reason', code: 'required' }] : []);
  return { ...a, status: to, rejectedAt: now, rejectionReason: input.reason, updatedAt: now };
}

/** committed|standing-by|reviewing → stepped-down (reviewer owner) with a required reason. Unpaid. */
export function stepDown(
  a: ReviewAssignment,
  input: { readonly reason: string },
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'step-down', actor);
  assertAssignmentOwner(a, 'step-down', actor);
  throwIfIssues(isBlank(input.reason) ? [{ path: 'reason', code: 'required' }] : []);
  return { ...a, status: to, steppedDownAt: now, stepDownReason: input.reason, updatedAt: now };
}

/** invited|committed|standing-by → released (system): the Job ended or the slot is no longer needed. Unpaid. */
export function releaseAssignment(
  a: ReviewAssignment,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'release', actor);
  return { ...a, status: to, releasedAt: now, updatedAt: now };
}

/** reviewing → released-paid (system): the Job was cancelled after Panel Start while this Reviewer was reviewing. Paid in full. */
export function releaseAssignmentPaid(
  a: ReviewAssignment,
  actor: Actor,
  now: Instant,
): ReviewAssignment {
  const to = assertTransition(ASSIGNMENT_MACHINE, a.status, 'release-paid', actor);
  return { ...a, status: to, releasedAt: now, updatedAt: now };
}

/** Counts toward maxActiveEvaluations. */
export function isActiveEvaluation(a: ReviewAssignment): boolean {
  return (ACTIVE_ASSIGNMENT_STATES as readonly string[]).includes(a.status);
}

/** Only 'accepted' and 'released-paid' assignments are paid. */
export function isPaidAssignment(a: ReviewAssignment): boolean {
  return (PAID_ASSIGNMENT_STATES as readonly string[]).includes(a.status);
}

/**
 * What Sieve owes for an Assignment (D34): the Job's frozen per-tier reviewerPayout for an `accepted` or
 * `released-paid` Assignment that is not a volunteer review; null otherwise. The service builds the pay
 * Posting only for a non-null amount. InvariantViolationError 'job-mismatch'.
 */
export function payDueFor(a: ReviewAssignment, job: Job): Money | null {
  if (a.jobId !== job.id) {
    throw new InvariantViolationError('job-mismatch');
  }
  if (a.payoutWaived || !isPaidAssignment(a)) {
    return null;
  }
  return requirePricing(job).reviewerPayout;
}
