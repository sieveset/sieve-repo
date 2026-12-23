import type { Brand } from './brand';
import { ValidationError } from './errors';

export type UserId = Brand<string, 'UserId'>;
export type JobId = Brand<string, 'JobId'>;
export type ApplicationId = Brand<string, 'ApplicationId'>;
export type ReviewAssignmentId = Brand<string, 'ReviewAssignmentId'>;
export type TransactionId = Brand<string, 'TransactionId'>;
export type PostingId = Brand<string, 'PostingId'>;
export type IntakeQueueEntryId = Brand<string, 'IntakeQueueEntryId'>;
export type RoleId = Brand<string, 'RoleId'>;
export type QuestionVersionId = Brand<string, 'QuestionVersionId'>;
export type PanelDecisionId = Brand<string, 'PanelDecisionId'>;
export type EvidencePackageId = Brand<string, 'EvidencePackageId'>;

const MAX_ID_LENGTH = 200;

function checkId(value: string, path: string): void {
  if (
    value.length === 0 ||
    value.length > MAX_ID_LENGTH ||
    value.includes('/') ||
    value.trim() !== value
  ) {
    throw new ValidationError([{ path, code: 'invalid-id' }]);
  }
}

// Ids are generated OUTSIDE the domain (repositories). These helpers only validate and brand them.
export function asUserId(value: string): UserId {
  checkId(value, 'userId');
  return value as UserId;
}
export function asJobId(value: string): JobId {
  checkId(value, 'jobId');
  return value as JobId;
}
export function asApplicationId(value: string): ApplicationId {
  checkId(value, 'applicationId');
  return value as ApplicationId;
}
export function asReviewAssignmentId(value: string): ReviewAssignmentId {
  checkId(value, 'reviewAssignmentId');
  return value as ReviewAssignmentId;
}
export function asTransactionId(value: string): TransactionId {
  checkId(value, 'transactionId');
  return value as TransactionId;
}
export function asPostingId(value: string): PostingId {
  checkId(value, 'postingId');
  return value as PostingId;
}
export function asIntakeQueueEntryId(value: string): IntakeQueueEntryId {
  checkId(value, 'intakeQueueEntryId');
  return value as IntakeQueueEntryId;
}
export function asRoleId(value: string): RoleId {
  checkId(value, 'roleId');
  return value as RoleId;
}
export function asQuestionVersionId(value: string): QuestionVersionId {
  checkId(value, 'questionVersionId');
  return value as QuestionVersionId;
}
export function asPanelDecisionId(value: string): PanelDecisionId {
  checkId(value, 'panelDecisionId');
  return value as PanelDecisionId;
}
export function asEvidencePackageId(value: string): EvidencePackageId {
  checkId(value, 'evidencePackageId');
  return value as EvidencePackageId;
}
