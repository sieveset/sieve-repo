import type { Role, UserId } from '../../../shared/domain';
import type { ReviewerProfile } from '../../reviews/domain';

/** What a Reviewer has recorded beyond their identity: Reviewer Eligibility's inputs. */
export type ReviewerDetails = Omit<ReviewerProfile, 'userId'>;

export interface User {
  readonly id: UserId;
  readonly roles: readonly Role[];
  /** Present once the User has reviewer details; null otherwise. */
  readonly reviewer: ReviewerDetails | null;
}

/** The profile Reviewer Eligibility reads, or null for a User without reviewer details. */
export function toReviewerProfile(user: User): ReviewerProfile | null {
  return user.reviewer === null ? null : { userId: user.id, ...user.reviewer };
}
