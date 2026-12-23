// Shared test fixtures for the domain tests.
import {
  DEFAULT_PLATFORM_SETTINGS,
  addDays,
  adminActor,
  asApplicationId,
  asEvidencePackageId,
  asIntakeQueueEntryId,
  asJobId,
  asPanelDecisionId,
  asPostingId,
  asQuestionVersionId,
  asReviewAssignmentId,
  asRoleId,
  asTransactionId,
  asUserId,
  clientActor,
  instant,
  money,
  professionalActor,
  reviewerActor,
  snapshotJobPolicy,
  type Actor,
  type ApplicationId,
  type EvidencePackageId,
  type Instant,
  type IntakeQueueEntryId,
  type JobId,
  type JobPolicy,
  type Money,
  type PanelDecisionId,
  type PlatformSettings,
  type PostingId,
  type QuestionVersionId,
  type ReviewAssignmentId,
  type RoleId,
  type TransactionId,
  type UserId,
} from '../shared/domain';

/** 2027-01-01T00:00:00Z — every test clock starts here. */
export const T0: Instant = instant(1_798_761_600_000);
export const at = (days: number): Instant => addDays(T0, days);

export const userId = (s: string): UserId => asUserId(s);
export const jobId = (s: string): JobId => asJobId(s);
export const applicationId = (s: string): ApplicationId => asApplicationId(s);
export const assignmentId = (s: string): ReviewAssignmentId => asReviewAssignmentId(s);
export const transactionId = (s: string): TransactionId => asTransactionId(s);
export const postingId = (s: string): PostingId => asPostingId(s);
export const queueEntryId = (s: string): IntakeQueueEntryId => asIntakeQueueEntryId(s);
export const roleId = (s: string): RoleId => asRoleId(s);
export const questionVersionId = (s: string): QuestionVersionId => asQuestionVersionId(s);
export const panelDecisionId = (s: string): PanelDecisionId => asPanelDecisionId(s);
export const evidencePackageId = (s: string): EvidencePackageId => asEvidencePackageId(s);

export const CLIENT_ID = userId('client-1');
export const OTHER_CLIENT_ID = userId('client-2');
export const PRO_ID = userId('pro-1');
export const OTHER_PRO_ID = userId('pro-2');
export const REVIEWER_ID = userId('rev-1');
export const OTHER_REVIEWER_ID = userId('rev-2');
export const ADMIN_ID = userId('admin-1');

export const CLIENT: Actor = clientActor(CLIENT_ID);
export const OTHER_CLIENT: Actor = clientActor(OTHER_CLIENT_ID);
export const PRO: Actor = professionalActor(PRO_ID);
export const OTHER_PRO: Actor = professionalActor(OTHER_PRO_ID);
export const REVIEWER: Actor = reviewerActor(REVIEWER_ID);
export const OTHER_REVIEWER: Actor = reviewerActor(OTHER_REVIEWER_ID);
export const ADMIN: Actor = adminActor(ADMIN_ID);

export const ROLE_FSD = roleId('role-fsd');
export const ROLE_ML = roleId('role-ml');

export const SETTINGS: PlatformSettings = DEFAULT_PLATFORM_SETTINGS;
export const POLICY: JobPolicy = snapshotJobPolicy(SETTINGS, ROLE_FSD);

export const USD = (amountMinor: number): Money => money(amountMinor, 'USD');
