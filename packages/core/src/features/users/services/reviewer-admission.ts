import {
  ActorNotAllowedError,
  requireUserId,
  type Actor,
  type UserId,
} from '../../../shared/domain';
import type { IdGenerator } from '../../../shared/infra/ids';
import type { Logger } from '../../../shared/infra/logger';
import {
  NotificationFailedError,
  type NotificationFailureReason,
  type Notifier,
} from '../../../shared/infra/notifications';

/** What an Admin can decide on a request to become a Reviewer. */
export const REVIEWER_ADMISSION_DECISIONS = ['admitted', 'turned-down'] as const;
export type ReviewerAdmissionDecision = (typeof REVIEWER_ADMISSION_DECISIONS)[number];

export interface ReviewerAdmissionInput {
  readonly uid: UserId;
  readonly decision: ReviewerAdmissionDecision;
}

export interface ReviewerAdmissionDeps {
  readonly notifier: Notifier;
  readonly ids: IdGenerator;
  readonly logger: Logger;
}

/**
 * Whether the email went out. `unknown` is a failure worth retrying, such as a timeout: the email
 * may have been sent.
 */
export type ReviewerAdmissionResult =
  | { readonly email: 'sent' }
  | {
      readonly email: 'not-sent';
      readonly reason: Exclude<NotificationFailureReason, 'unavailable'>;
    }
  | { readonly email: 'unknown' };

/**
 * Emails a User an Admin's Reviewer Admission decision (CONTEXT.md). Admin only: anyone else gets
 * ActorNotAllowedError. Until issue 07 this only sends the email, outside any unit of work: the admin
 * page records the decision itself, and calls this after that write succeeds. Issue 07 extends it
 * to record the decision and move `notify` into `afterCommit`. A send that fails is reported in the
 * result, never thrown; anything else unexpected is thrown as it is.
 */
export async function decideReviewerAdmission(
  { notifier, ids, logger }: ReviewerAdmissionDeps,
  { uid, decision }: ReviewerAdmissionInput,
  actor: Actor,
): Promise<ReviewerAdmissionResult> {
  if (actor.kind !== 'admin') {
    throw new ActorNotAllowedError(
      'reviewer-admission',
      'decide-reviewer-admission',
      actor.kind,
      'actor-kind',
    );
  }
  const kind = decision === 'admitted' ? 'reviewer-admitted' : 'reviewer-turned-down';
  const decisionId = ids.next();
  // The audit trail until issue 07 records the decision itself: who sent which email to whom.
  logger.info('Reviewer Admission email', {
    adminUid: requireUserId(actor),
    targetUid: uid,
    kind,
    decisionId,
  });
  try {
    await notifier.notify({ kind, to: uid, decisionId });
  } catch (error) {
    if (!(error instanceof NotificationFailedError)) throw error;
    return error.reason === 'unavailable'
      ? { email: 'unknown' }
      : { email: 'not-sent', reason: error.reason };
  }
  return { email: 'sent' };
}
