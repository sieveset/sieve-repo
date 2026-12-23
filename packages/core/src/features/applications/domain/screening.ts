import {
  GuardViolationError,
  isBlank,
  isPositiveMoney,
  sampleWithoutReplacement,
  throwIfIssues,
  type Money,
  type QuestionVersionId,
  type Rng,
  type ValidationIssue,
} from '../../../shared/domain';
import type { Job } from '../../jobs/domain';

/** A multiple-choice Knowledge Check question from the versioned Question Bank. */
export interface ScreeningQuestion {
  readonly questionVersionId: QuestionVersionId;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correctOptionIndex: number;
}

function questionIssues(q: ScreeningQuestion, path: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (isBlank(q.prompt)) {
    issues.push({ path: `${path}.prompt`, code: 'required' });
  }
  if (q.options.length < 2 || q.options.some(isBlank)) {
    issues.push({ path: `${path}.options`, code: 'invalid-options' });
  }
  if (
    !Number.isSafeInteger(q.correctOptionIndex) ||
    q.correctOptionIndex < 0 ||
    q.correctOptionIndex >= q.options.length
  ) {
    issues.push({ path: `${path}.correctOptionIndex`, code: 'out-of-range' });
  }
  return issues;
}

/**
 * Draws the Knowledge Check: every approved client-suggested question first, then random
 * questions from the bank to reach `count`. Pure given the Rng.
 * ValidationError: <list>.<i>.prompt:required, .options:invalid-options, .correctOptionIndex:out-of-range,
 *   questions:duplicate-question (same questionVersionId twice across bank + suggested).
 * GuardViolationError: 'too-many-approved-questions' (suggested > count), 'question-bank-too-small'.
 */
export function drawScreeningQuestions(input: {
  readonly bank: readonly ScreeningQuestion[];
  readonly approvedSuggested: readonly ScreeningQuestion[];
  readonly count: number;
  readonly rng: Rng;
}): readonly ScreeningQuestion[] {
  const issues: ValidationIssue[] = [];
  input.bank.forEach((q, i) => issues.push(...questionIssues(q, `bank.${String(i)}`)));
  input.approvedSuggested.forEach((q, i) =>
    issues.push(...questionIssues(q, `approvedSuggested.${String(i)}`)),
  );
  const ids = [...input.bank, ...input.approvedSuggested].map((q) => q.questionVersionId);
  if (new Set(ids).size !== ids.length) {
    issues.push({ path: 'questions', code: 'duplicate-question' });
  }
  throwIfIssues(issues);
  if (input.approvedSuggested.length > input.count) {
    throw new GuardViolationError(['too-many-approved-questions']);
  }
  const fromBank = input.count - input.approvedSuggested.length;
  if (input.bank.length < fromBank) {
    throw new GuardViolationError(['question-bank-too-small']);
  }
  return [...input.approvedSuggested, ...sampleWithoutReplacement(input.bank, fromBank, input.rng)];
}

export interface QualificationAnswer {
  readonly qualification: string;
  readonly met: boolean;
}

/** The Professional's declared Eligibility Check answers. */
export interface EligibilityAnswers {
  /** Must be null when the Job has no startBy date, a boolean otherwise. */
  readonly availableByStartDate: boolean | null;
  readonly withinBudget: boolean;
  /** Exactly one answer per Job requiredQualification. */
  readonly qualifications: readonly QualificationAnswer[];
  /** The Professional's rate for this Job (blinded until Delivery). */
  readonly rate: Money;
}

export interface EligibilityResult {
  readonly passed: boolean;
  /** 'available-by-start-date' | 'within-budget' | `qualification:${name}` for every failed check. */
  readonly failedChecks: readonly string[];
}

/**
 * Grades Eligibility Checks against the Job.
 * ValidationError: availableByStartDate:required | must-be-null; qualifications:mismatch
 * (answers must cover exactly the Job's requiredQualifications, once each); rate:not-positive;
 * rate:currency-mismatch (rate currency must equal the Job budget currency).
 */
export function gradeEligibility(job: Job, answers: EligibilityAnswers): EligibilityResult {
  const issues: ValidationIssue[] = [];
  if (job.startBy !== null && answers.availableByStartDate === null) {
    issues.push({ path: 'availableByStartDate', code: 'required' });
  }
  if (job.startBy === null && answers.availableByStartDate !== null) {
    issues.push({ path: 'availableByStartDate', code: 'must-be-null' });
  }
  const answered = answers.qualifications.map((q) => q.qualification);
  const required = job.requiredQualifications;
  if (
    answered.length !== required.length ||
    new Set(answered).size !== answered.length ||
    required.some((q) => !answered.includes(q))
  ) {
    issues.push({ path: 'qualifications', code: 'mismatch' });
  }
  if (!isPositiveMoney(answers.rate)) {
    issues.push({ path: 'rate', code: 'not-positive' });
  }
  if (job.budget !== null && answers.rate.currency !== job.budget.min.currency) {
    issues.push({ path: 'rate', code: 'currency-mismatch' });
  }
  throwIfIssues(issues);
  const failedChecks: string[] = [];
  if (answers.availableByStartDate === false) {
    failedChecks.push('available-by-start-date');
  }
  if (!answers.withinBudget) {
    failedChecks.push('within-budget');
  }
  for (const q of answers.qualifications) {
    if (!q.met) {
      failedChecks.push(`qualification:${q.qualification}`);
    }
  }
  return { passed: failedChecks.length === 0, failedChecks };
}

/**
 * Number of correct answers. `answers[i]` is the chosen option index for `questions[i]`.
 * ValidationError: answers:wrong-length; answers.<i>:out-of-range.
 */
export function gradeKnowledgeCheck(
  questions: readonly ScreeningQuestion[],
  answers: readonly number[],
): number {
  if (answers.length !== questions.length) {
    throwIfIssues([{ path: 'answers', code: 'wrong-length' }]);
  }
  const issues: ValidationIssue[] = [];
  let correct = 0;
  questions.forEach((q, i) => {
    const answer = answers[i] as number;
    if (!Number.isSafeInteger(answer) || answer < 0 || answer >= q.options.length) {
      issues.push({ path: `answers.${String(i)}`, code: 'out-of-range' });
    } else if (answer === q.correctOptionIndex) {
      correct += 1;
    }
  });
  throwIfIssues(issues);
  return correct;
}
