import type { Instant, JobId, ReviewAssignmentId, UserId } from '../../../shared/domain';
import type { AssignmentStatus } from './assignment-machine';

export const PANEL_POSITIONS = ['panelist', 'standby', 'expansion'] as const;
export type PanelPosition = (typeof PANEL_POSITIONS)[number];

export interface ReviewAssignment {
  readonly id: ReviewAssignmentId;
  readonly jobId: JobId;
  readonly reviewerId: UserId;
  readonly position: PanelPosition;
  readonly status: AssignmentStatus;
  /** Frozen at invitation from the Reviewer's Volunteer Agreement (D34): a volunteer review is never paid. */
  readonly payoutWaived: boolean;
  readonly assignedBy: 'admin' | 'system';
  readonly assignedByUserId: UserId | null;
  readonly invitedAt: Instant;
  readonly respondBy: Instant;
  readonly committedAt: Instant | null;
  readonly reviewStartedAt: Instant | null;
  readonly reviewDueAt: Instant | null;
  readonly submittedAt: Instant | null;
  readonly acceptedAt: Instant | null;
  readonly acceptedBy: 'admin' | 'system' | null;
  readonly rejectedAt: Instant | null;
  readonly rejectionReason: string | null;
  readonly declinedAt: Instant | null;
  readonly invitationExpiredAt: Instant | null;
  readonly removedAt: Instant | null;
  readonly steppedDownAt: Instant | null;
  readonly stepDownReason: string | null;
  readonly releasedAt: Instant | null;
  readonly updatedAt: Instant;
}
