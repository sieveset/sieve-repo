import {
  throwIfIssues,
  type QuestionVersionId,
  type RoleId,
  type ValidationIssue,
} from '../../../shared/domain';

/** One versioned rubric question (Assessment Framework). Question text and anchors live in content, not here. */
export interface RubricQuestion {
  readonly questionVersionId: QuestionVersionId;
  /** Stable id across versions, e.g. 'FSD-01'. */
  readonly questionId: string;
  readonly competency: string;
  readonly displayOrder: number;
}

/** A versioned RoleDefinition's rubric: the questions every Review of this role answers. */
export interface Rubric {
  readonly roleId: RoleId;
  readonly roleVersion: number;
  readonly questions: readonly RubricQuestion[];
}

export const RUBRIC_MAX_QUESTIONS = 20;

/**
 * ValidationError: roleVersion:out-of-range; questions:empty; questions:too-many;
 * questions:duplicate-question-version; questions:duplicate-question-id; questions:duplicate-display-order.
 */
export function validateRubric(rubric: Rubric): void {
  const issues: ValidationIssue[] = [];
  if (!Number.isSafeInteger(rubric.roleVersion) || rubric.roleVersion < 1) {
    issues.push({ path: 'roleVersion', code: 'out-of-range' });
  }
  const qs = rubric.questions;
  if (qs.length === 0) {
    issues.push({ path: 'questions', code: 'empty' });
  }
  if (qs.length > RUBRIC_MAX_QUESTIONS) {
    issues.push({ path: 'questions', code: 'too-many' });
  }
  if (new Set(qs.map((q) => q.questionVersionId)).size !== qs.length) {
    issues.push({ path: 'questions', code: 'duplicate-question-version' });
  }
  if (new Set(qs.map((q) => q.questionId)).size !== qs.length) {
    issues.push({ path: 'questions', code: 'duplicate-question-id' });
  }
  if (new Set(qs.map((q) => q.displayOrder)).size !== qs.length) {
    issues.push({ path: 'questions', code: 'duplicate-display-order' });
  }
  throwIfIssues(issues);
}

/** Questions sorted by displayOrder ascending (the canonical order for Responses and item matrices). */
export function orderedQuestions(rubric: Rubric): readonly RubricQuestion[] {
  return [...rubric.questions].sort((a, b) => a.displayOrder - b.displayOrder);
}
