import {
  InvariantViolationError,
  throwIfIssues,
  type ApplicationId,
  type EvidencePackageId,
  type Instant,
  type JobId,
  type QuestionVersionId,
  type ReviewAssignmentId,
  type RoleId,
  type UserId,
  type ValidationIssue,
} from '../../../shared/domain';
import type { ReviewAssignment } from './assignment';
import { orderedQuestions, validateRubric, type Rubric } from './rubric';

export const SCORES = [1, 2, 3, 4, 5] as const;
export type Score = (typeof SCORES)[number];

/** Longest accepted Justification, in characters after trimming. */
export const JUSTIFICATION_MAX_CHARS = 2000;

/**
 * One answer to one rubric question: always a 1–5 score with its Justification. There is no "unable to
 * assess" answer (D27): thin or missing evidence earns a low score with a justification saying so.
 */
export interface ReviewResponse {
  readonly questionVersionId: QuestionVersionId;
  readonly score: Score;
  /** The Reviewer's reason for the score (required, D28). Stored exactly as submitted. */
  readonly justification: string;
}

/** What the Reviewer submits for one Application (before validation). */
export interface ReviewDraft {
  readonly applicationId: ApplicationId;
  readonly responses: readonly ReviewResponse[];
}

/** One pool Application as review validation needs it: its id and its frozen Evidence Package (if any). */
export interface ReviewPoolEntry {
  readonly applicationId: ApplicationId;
  readonly evidencePackageId: EvidencePackageId | null;
}

/**
 * One Reviewer's immutable scoring of one Application's Evidence Package. Responses are in rubric
 * displayOrder. Kept permanently once validated (D29).
 */
export interface Review {
  readonly assignmentId: ReviewAssignmentId;
  readonly reviewerId: UserId;
  readonly jobId: JobId;
  readonly applicationId: ApplicationId;
  readonly roleId: RoleId;
  readonly roleVersion: number;
  /** The Evidence Package the Reviewer scored (with roleVersion and question versions: the review snapshot). */
  readonly evidencePackageId: EvidencePackageId;
  readonly responses: readonly ReviewResponse[];
  readonly submittedAt: Instant;
}

/** Proof that a full Review set passed validation. Only validateReviewSet creates it. */
export interface ValidatedReviewSet {
  readonly kind: 'validated-review-set';
  readonly assignmentId: ReviewAssignmentId;
  readonly reviews: readonly Review[];
}

/**
 * Validates a complete submission: exactly one Review per pool Application, each answering every
 * rubric question exactly once. Collects ALL issues, then throws one ValidationError.
 * Issue codes (path in brackets):
 *   [reviews] missing-review-for-application, unknown-application, duplicate-review
 *   [reviews.<applicationId>] missing-response, unknown-question, duplicate-response
 *   [reviews.<applicationId>.<questionVersionId>] score-out-of-range (not an integer 1..5),
 *     justification-required (blank), justification-too-short (< minJustificationChars after trimming),
 *     justification-too-long (> JUSTIFICATION_MAX_CHARS after trimming)
 * InvariantViolationError 'rubric-role-mismatch' when the rubric is not for the Assignment's Job role
 * (the caller passes jobRoleId); 'evidence-package-missing' when a pool Application has no frozen
 * Evidence Package. Each Review records its Application's Evidence Package.
 */
export function validateReviewSet(input: {
  readonly assignment: ReviewAssignment;
  readonly jobRoleId: RoleId;
  readonly rubric: Rubric;
  readonly pool: readonly ReviewPoolEntry[];
  readonly drafts: readonly ReviewDraft[];
  /** From the Job Policy. */
  readonly minJustificationChars: number;
  readonly now: Instant;
}): ValidatedReviewSet {
  validateRubric(input.rubric);
  if (input.rubric.roleId !== input.jobRoleId) {
    throw new InvariantViolationError('rubric-role-mismatch');
  }
  const evidencePackages = new Map<ApplicationId, EvidencePackageId>();
  for (const entry of input.pool) {
    if (entry.evidencePackageId === null) {
      throw new InvariantViolationError('evidence-package-missing');
    }
    evidencePackages.set(entry.applicationId, entry.evidencePackageId);
  }
  const poolIds = [...evidencePackages.keys()];
  const issues: ValidationIssue[] = [];
  const draftIds = input.drafts.map((d) => d.applicationId);
  if (new Set(draftIds).size !== draftIds.length) {
    issues.push({ path: 'reviews', code: 'duplicate-review' });
  }
  if (draftIds.some((id) => !poolIds.includes(id))) {
    issues.push({ path: 'reviews', code: 'unknown-application' });
  }
  if (poolIds.some((id) => !draftIds.includes(id))) {
    issues.push({ path: 'reviews', code: 'missing-review-for-application' });
  }
  const questions = orderedQuestions(input.rubric);
  const questionIds = questions.map((q) => q.questionVersionId);
  const reviews: Review[] = [];
  for (const draft of input.drafts) {
    const base = `reviews.${draft.applicationId}`;
    const answered = draft.responses.map((r) => r.questionVersionId);
    if (new Set(answered).size !== answered.length) {
      issues.push({ path: base, code: 'duplicate-response' });
    }
    if (answered.some((id) => !questionIds.includes(id))) {
      issues.push({ path: base, code: 'unknown-question' });
    }
    if (questionIds.some((id) => !answered.includes(id))) {
      issues.push({ path: base, code: 'missing-response' });
    }
    for (const response of draft.responses) {
      const path = `${base}.${response.questionVersionId}`;
      if (!(SCORES as readonly unknown[]).includes(response.score)) {
        issues.push({ path, code: 'score-out-of-range' });
      }
      const length = response.justification.trim().length;
      if (length === 0) {
        issues.push({ path, code: 'justification-required' });
      } else if (length < input.minJustificationChars) {
        issues.push({ path, code: 'justification-too-short' });
      } else if (length > JUSTIFICATION_MAX_CHARS) {
        issues.push({ path, code: 'justification-too-long' });
      }
    }
    const ordered = questionIds
      .map((id) => draft.responses.find((r) => r.questionVersionId === id))
      .filter((r): r is ReviewResponse => r !== undefined);
    const evidencePackageId = evidencePackages.get(draft.applicationId);
    if (evidencePackageId === undefined) {
      continue; // unknown Application: already reported as reviews:unknown-application
    }
    reviews.push({
      assignmentId: input.assignment.id,
      reviewerId: input.assignment.reviewerId,
      jobId: input.assignment.jobId,
      applicationId: draft.applicationId,
      roleId: input.rubric.roleId,
      roleVersion: input.rubric.roleVersion,
      evidencePackageId,
      responses: ordered,
      submittedAt: input.now,
    });
  }
  throwIfIssues(issues);
  return { kind: 'validated-review-set', assignmentId: input.assignment.id, reviews };
}
