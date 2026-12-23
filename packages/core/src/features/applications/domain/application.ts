import type {
  ApplicationId,
  EvidencePackageId,
  Instant,
  JobId,
  Money,
  QuestionVersionId,
  UserId,
} from '../../../shared/domain';
import type { ApplicationStatus } from './application-machine';
import type { ScreeningQuestion } from './screening';

export type ScreeningFailureReason = 'eligibility' | 'knowledge' | 'expired';

/** What the Application records about its screening. Correct answers live only in ScreeningSession. */
export interface ScreeningRecord {
  readonly startedAt: Instant;
  readonly expiresAt: Instant;
  readonly questionVersionIds: readonly QuestionVersionId[];
  readonly passMark: number;
  readonly submittedAt: Instant | null;
  readonly knowledgeScore: number | null;
  readonly failedEligibilityChecks: readonly string[];
}

export interface Application {
  readonly id: ApplicationId;
  readonly jobId: JobId;
  readonly professionalId: UserId;
  readonly status: ApplicationStatus;
  readonly createdAt: Instant;
  readonly updatedAt: Instant;
  readonly screening: ScreeningRecord;
  readonly screeningFailureReason: ScreeningFailureReason | null;
  /** The Professional's rate for this Job, declared at screening; blinded until Delivery. */
  readonly rate: Money | null;
  /** Frozen Evidence Package reviewers score; set when screening is passed. */
  readonly evidencePackageId: EvidencePackageId | null;
  readonly qualifiedAt: Instant | null;
  readonly rank: number | null;
  /** The deciding panel's Panel Score (D30). */
  readonly panelScore: number | null;
  readonly withdrawnAt: Instant | null;
  readonly withdrawnAfterPanelStart: boolean;
  readonly deliveredAt: Instant | null;
  readonly voidedAt: Instant | null;
}

/** Server-only record (never sent to the browser with answers): the drawn questions and the answers given. */
export interface ScreeningSession {
  readonly applicationId: ApplicationId;
  readonly jobId: JobId;
  readonly questions: readonly ScreeningQuestion[];
  readonly knowledgeAnswers: readonly number[] | null;
  readonly submittedAt: Instant | null;
}
