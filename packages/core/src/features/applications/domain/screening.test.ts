import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { mulberry32 } from '../../../shared/domain';
import { guardViolationsOf, validationIssuesOf } from '../../../test-support/assertions';
import { USD, at, questionVersionId } from '../../../test-support/fixtures';
import {
  drawScreeningQuestions,
  gradeEligibility,
  gradeKnowledgeCheck,
  type EligibilityAnswers,
  type ScreeningQuestion,
} from './index';

const q = (id: string, correct = 0): ScreeningQuestion => ({
  questionVersionId: questionVersionId(id),
  prompt: `Question ${id}?`,
  options: ['A', 'B', 'C', 'D'],
  correctOptionIndex: correct,
});
const BANK = Array.from({ length: 20 }, (_, i) => q(`b${String(i)}`, i % 4));

describe('drawScreeningQuestions', () => {
  it('draws approved suggested questions first, then random bank questions, deterministically per seed', () => {
    const suggested = [q('s1'), q('s2')];
    const a = drawScreeningQuestions({
      bank: BANK,
      approvedSuggested: suggested,
      count: 10,
      rng: mulberry32(5),
    });
    const b = drawScreeningQuestions({
      bank: BANK,
      approvedSuggested: suggested,
      count: 10,
      rng: mulberry32(5),
    });
    expect(a).toEqual(b);
    expect(a).toHaveLength(10);
    expect(a.slice(0, 2)).toEqual(suggested);
    expect(new Set(a.map((x) => x.questionVersionId)).size).toBe(10);
    expect(a.slice(2).every((x) => BANK.includes(x))).toBe(true);
  });

  it('guards: too many approved, bank too small', () => {
    expect(
      guardViolationsOf(() =>
        drawScreeningQuestions({
          bank: BANK,
          approvedSuggested: [q('s1'), q('s2')],
          count: 1,
          rng: mulberry32(1),
        }),
      ),
    ).toEqual(['too-many-approved-questions']);
    expect(
      guardViolationsOf(() =>
        drawScreeningQuestions({
          bank: BANK.slice(0, 7),
          approvedSuggested: [q('s1')],
          count: 9,
          rng: mulberry32(1),
        }),
      ),
    ).toEqual(['question-bank-too-small']);
    expect(
      drawScreeningQuestions({
        bank: BANK.slice(0, 8),
        approvedSuggested: [q('s1')],
        count: 9,
        rng: mulberry32(1),
      }),
    ).toHaveLength(9);
  });

  it('validates every question and duplicate ids', () => {
    expect(
      validationIssuesOf(() =>
        drawScreeningQuestions({
          bank: [
            { ...q('x'), prompt: ' ' },
            { ...q('y'), options: ['only'] },
            { ...q('z'), correctOptionIndex: 4 },
            { ...q('w'), options: ['A', ' '] },
          ],
          approvedSuggested: [{ ...q('x'), correctOptionIndex: -1 }],
          count: 2,
          rng: mulberry32(1),
        }),
      ),
    ).toEqual([
      'bank.0.prompt:required',
      'bank.1.options:invalid-options',
      'bank.2.correctOptionIndex:out-of-range',
      'bank.3.options:invalid-options',
      'approvedSuggested.0.correctOptionIndex:out-of-range',
      'questions:duplicate-question',
    ]);
  });

  it('property: always exactly count distinct questions', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 20 }), fc.integer(), (count, seed) => {
        const out = drawScreeningQuestions({
          bank: BANK,
          approvedSuggested: [],
          count,
          rng: mulberry32(seed),
        });
        expect(out).toHaveLength(count);
        expect(new Set(out.map((x) => x.questionVersionId)).size).toBe(count);
      }),
    );
  });
});

const JOB = jobIn('accepting-applications', {
  startBy: at(30),
  requiredQualifications: ['OSCP', 'CISSP'],
});
const YES: EligibilityAnswers = {
  availableByStartDate: true,
  withinBudget: true,
  qualifications: [
    { qualification: 'OSCP', met: true },
    { qualification: 'CISSP', met: true },
  ],
  rate: USD(9_000),
};

describe('gradeEligibility', () => {
  it('passes when every check is yes', () => {
    expect(gradeEligibility(JOB, YES)).toEqual({ passed: true, failedChecks: [] });
  });

  it('lists every failed check', () => {
    expect(
      gradeEligibility(JOB, {
        ...YES,
        availableByStartDate: false,
        withinBudget: false,
        qualifications: [
          { qualification: 'OSCP', met: false },
          { qualification: 'CISSP', met: true },
        ],
      }),
    ).toEqual({
      passed: false,
      failedChecks: ['available-by-start-date', 'within-budget', 'qualification:OSCP'],
    });
  });

  it('validates the answer shape against the Job', () => {
    expect(
      validationIssuesOf(() => gradeEligibility(JOB, { ...YES, availableByStartDate: null })),
    ).toEqual(['availableByStartDate:required']);
    const noDate = jobIn('accepting-applications');
    expect(validationIssuesOf(() => gradeEligibility(noDate, { ...YES }))).toEqual([
      'availableByStartDate:must-be-null',
      'qualifications:mismatch',
    ]);
    expect(
      gradeEligibility(noDate, { ...YES, availableByStartDate: null, qualifications: [] }).passed,
    ).toBe(true);
    expect(
      validationIssuesOf(() =>
        gradeEligibility(JOB, { ...YES, qualifications: [{ qualification: 'OSCP', met: true }] }),
      ),
    ).toEqual(['qualifications:mismatch']);
    expect(
      validationIssuesOf(() =>
        gradeEligibility(JOB, {
          ...YES,
          qualifications: [
            { qualification: 'OSCP', met: true },
            { qualification: 'OSCP', met: true },
          ],
        }),
      ),
    ).toEqual(['qualifications:mismatch']);
    expect(
      validationIssuesOf(() =>
        gradeEligibility(JOB, {
          ...YES,
          qualifications: [
            { qualification: 'OSCP', met: true },
            { qualification: 'AWS', met: true },
          ],
        }),
      ),
    ).toEqual(['qualifications:mismatch']);
    expect(validationIssuesOf(() => gradeEligibility(JOB, { ...YES, rate: USD(0) }))).toEqual([
      'rate:not-positive',
    ]);
    expect(
      validationIssuesOf(() =>
        gradeEligibility(JOB, { ...YES, rate: { amountMinor: 5, currency: 'EUR' } }),
      ),
    ).toEqual(['rate:currency-mismatch']);
    expect(
      gradeEligibility(jobIn('accepting-applications', { budget: null }), {
        ...YES,
        availableByStartDate: null,
        qualifications: [],
      }).passed,
    ).toBe(true);
  });
});

describe('gradeKnowledgeCheck', () => {
  const qs = [q('a', 0), q('b', 1), q('c', 2)];
  it('counts correct answers', () => {
    expect(gradeKnowledgeCheck(qs, [0, 1, 2])).toBe(3);
    expect(gradeKnowledgeCheck(qs, [0, 0, 0])).toBe(1);
    expect(gradeKnowledgeCheck([], [])).toBe(0);
  });
  it('validates answers', () => {
    expect(validationIssuesOf(() => gradeKnowledgeCheck(qs, [0, 1]))).toEqual([
      'answers:wrong-length',
    ]);
    expect(validationIssuesOf(() => gradeKnowledgeCheck(qs, [4, -1, 0.5]))).toEqual([
      'answers.0:out-of-range',
      'answers.1:out-of-range',
      'answers.2:out-of-range',
    ]);
  });
});
