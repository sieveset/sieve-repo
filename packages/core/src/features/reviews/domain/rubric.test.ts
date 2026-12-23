import { describe, expect, it } from 'vitest';
import { RUBRIC } from '../../../test-support/review-builders';
import { validationIssuesOf } from '../../../test-support/assertions';
import { questionVersionId } from '../../../test-support/fixtures';
import { orderedQuestions, validateRubric } from './index';

describe('rubric', () => {
  it('validateRubric accepts the 8-question rubric and rejects malformed ones', () => {
    expect(() => {
      validateRubric(RUBRIC);
    }).not.toThrow();
    const [first] = RUBRIC.questions;
    const dup = first as (typeof RUBRIC.questions)[number];
    expect(
      validationIssuesOf(() => {
        validateRubric({ ...RUBRIC, roleVersion: 0, questions: [] });
      }),
    ).toEqual(['roleVersion:out-of-range', 'questions:empty']);
    expect(
      validationIssuesOf(() => {
        validateRubric({ ...RUBRIC, questions: [dup, dup] });
      }),
    ).toEqual([
      'questions:duplicate-question-version',
      'questions:duplicate-question-id',
      'questions:duplicate-display-order',
    ]);
    const many = Array.from({ length: 21 }, (_, i) => ({
      ...dup,
      questionVersionId: questionVersionId(`x${String(i)}`),
      questionId: `X${String(i)}`,
      displayOrder: i,
    }));
    expect(
      validationIssuesOf(() => {
        validateRubric({ ...RUBRIC, questions: many });
      }),
    ).toEqual(['questions:too-many']);
  });

  it('orderedQuestions sorts by displayOrder without mutating', () => {
    const reversed = { ...RUBRIC, questions: [...RUBRIC.questions].reverse() };
    expect(orderedQuestions(reversed).map((q) => q.displayOrder)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(reversed.questions[0]?.displayOrder).toBe(8);
  });
});
