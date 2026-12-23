import { describe, expect, it } from 'vitest';
import { RUBRIC, assignmentIn } from '../../../test-support/review-builders';
import { invariantOf, validationIssuesOf } from '../../../test-support/assertions';
import {
  POLICY,
  REVIEWER_ID,
  ROLE_FSD,
  ROLE_ML,
  T0,
  applicationId,
  questionVersionId,
  evidencePackageId,
} from '../../../test-support/fixtures';
import {
  JUSTIFICATION_MAX_CHARS,
  validateReviewSet,
  type ReviewDraft,
  type ReviewResponse,
} from './index';

const qv = (n: number) => questionVersionId(`q${String(n)}`);
const JUSTIFICATION = 'The portfolio shows two production services with tests.';
const responses = (score: ReviewResponse['score'] = 4): ReviewResponse[] =>
  [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    questionVersionId: qv(n),
    score,
    justification: JUSTIFICATION,
  }));
const POOL = [applicationId('app-1'), applicationId('app-2')];
const POOL_ENTRIES = POOL.map((id) => ({
  applicationId: id,
  evidencePackageId: evidencePackageId(`ep-${id}`),
}));
const drafts = (): ReviewDraft[] =>
  POOL.map((id) => ({ applicationId: id, responses: responses() }));
const base = () => ({
  assignment: assignmentIn('reviewing'),
  jobRoleId: ROLE_FSD,
  rubric: RUBRIC,
  pool: POOL_ENTRIES,
  drafts: drafts(),
  minJustificationChars: POLICY.minJustificationChars,
  now: T0,
});

describe('validateReviewSet', () => {
  it('produces one Review per Application, responses in rubric order', () => {
    const shuffled = drafts().map((d) => ({ ...d, responses: [...d.responses].reverse() }));
    const set = validateReviewSet({ ...base(), drafts: shuffled });
    expect(set.kind).toBe('validated-review-set');
    expect(set.assignmentId).toBe('asg-1');
    expect(set.reviews).toHaveLength(2);
    expect(set.reviews[0]).toMatchObject({
      assignmentId: 'asg-1',
      reviewerId: REVIEWER_ID,
      jobId: 'job-1',
      applicationId: 'app-1',
      roleId: ROLE_FSD,
      roleVersion: 1,
      evidencePackageId: evidencePackageId('ep-app-1'),
      submittedAt: T0,
    });
    expect(set.reviews[1]?.evidencePackageId).toBe('ep-app-2');
    expect(set.reviews[0]?.responses.map((r) => r.questionVersionId)).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8].map(qv),
    );
  });

  it('every Response is a 1..5 score — there is no insufficient-evidence answer', () => {
    const d = drafts();
    const bad: ReviewDraft = {
      applicationId: POOL[0] ?? applicationId('x'),
      responses: responses().map((r, i) =>
        i === 0
          ? { ...r, score: 'insufficient-evidence' as never }
          : i === 1
            ? { ...r, score: 6 as never }
            : i === 2
              ? { ...r, score: 0 as never }
              : i === 3
                ? { ...r, score: 2.5 as never }
                : r,
      ),
    };
    expect(
      validationIssuesOf(() =>
        validateReviewSet({ ...base(), drafts: [bad, d[1] as ReviewDraft] }),
      ),
    ).toEqual([
      'reviews.app-1.q1:score-out-of-range',
      'reviews.app-1.q2:score-out-of-range',
      'reviews.app-1.q3:score-out-of-range',
      'reviews.app-1.q4:score-out-of-range',
    ]);
    const lowest: ReviewDraft = {
      applicationId: POOL[0] ?? applicationId('x'),
      responses: responses(1),
    };
    expect(
      validateReviewSet({ ...base(), drafts: [lowest, d[1] as ReviewDraft] }).reviews[0]
        ?.responses[0]?.score,
    ).toBe(1);
  });

  it('every Response needs a Justification of the policy length (trimmed), at most 2000 chars', () => {
    const d = drafts();
    const withJustifications = (texts: readonly string[]): ReviewDraft => ({
      applicationId: POOL[0] ?? applicationId('x'),
      responses: responses().map((r, i) => ({ ...r, justification: texts[i] ?? JUSTIFICATION })),
    });
    const tooShort = 'x'.repeat(39);
    const exact = 'y'.repeat(40);
    expect(
      validationIssuesOf(() =>
        validateReviewSet({
          ...base(),
          drafts: [
            withJustifications(['', '   ', tooShort, `  ${tooShort}  `, 'z'.repeat(2001)]),
            d[1] as ReviewDraft,
          ],
        }),
      ),
    ).toEqual([
      'reviews.app-1.q1:justification-required',
      'reviews.app-1.q2:justification-required',
      'reviews.app-1.q3:justification-too-short',
      'reviews.app-1.q4:justification-too-short',
      'reviews.app-1.q5:justification-too-long',
    ]);
    const ok = validateReviewSet({
      ...base(),
      drafts: [withJustifications([exact, 'w'.repeat(2000)]), d[1] as ReviewDraft],
    });
    expect(ok.reviews[0]?.responses[0]?.justification).toBe(exact);
    expect(JUSTIFICATION_MAX_CHARS).toBe(2000);
  });

  it('the minimum length comes from the Job Policy', () => {
    const d = drafts();
    const short: ReviewDraft = {
      applicationId: POOL[0] ?? applicationId('x'),
      responses: responses().map((r) => ({ ...r, justification: 'No tests anywhere.' })),
    };
    expect(() =>
      validateReviewSet({
        ...base(),
        minJustificationChars: 10,
        drafts: [short, d[1] as ReviewDraft],
      }),
    ).not.toThrow();
    expect(
      validationIssuesOf(() =>
        validateReviewSet({ ...base(), drafts: [short, d[1] as ReviewDraft] }),
      ),
    ).toHaveLength(8);
  });

  it('a pool Application without a frozen Evidence Package cannot be reviewed', () => {
    const pool = [
      { applicationId: applicationId('app-1'), evidencePackageId: evidencePackageId('ep-app-1') },
      { applicationId: applicationId('app-2'), evidencePackageId: null },
    ];
    expect(invariantOf(() => validateReviewSet({ ...base(), pool }))).toBe(
      'evidence-package-missing',
    );
  });

  it('pool coverage: missing, unknown, duplicate reviews', () => {
    const [a] = drafts();
    const first = a as ReviewDraft;
    expect(validationIssuesOf(() => validateReviewSet({ ...base(), drafts: [first] }))).toEqual([
      'reviews:missing-review-for-application',
    ]);
    expect(
      validationIssuesOf(() =>
        validateReviewSet({
          ...base(),
          drafts: [...drafts(), { applicationId: applicationId('app-x'), responses: responses() }],
        }),
      ),
    ).toEqual(['reviews:unknown-application']);
    expect(
      validationIssuesOf(() => validateReviewSet({ ...base(), drafts: [...drafts(), first] })),
    ).toEqual(['reviews:duplicate-review']);
  });

  it('response coverage: missing, unknown, duplicate responses', () => {
    const [a, b] = drafts() as [ReviewDraft, ReviewDraft];
    const missing = { ...a, responses: a.responses.slice(1) };
    const unknown = {
      ...b,
      responses: [
        ...b.responses,
        { questionVersionId: qv(99), score: 3 as const, justification: JUSTIFICATION },
      ],
    };
    expect(
      validationIssuesOf(() => validateReviewSet({ ...base(), drafts: [missing, unknown] })),
    ).toEqual(['reviews.app-1:missing-response', 'reviews.app-2:unknown-question']);
    const dup = { ...a, responses: [...a.responses, a.responses[0] as ReviewResponse] };
    expect(validationIssuesOf(() => validateReviewSet({ ...base(), drafts: [dup, b] }))).toEqual([
      'reviews.app-1:duplicate-response',
    ]);
  });

  it('rubric must be valid and belong to the Job role', () => {
    expect(invariantOf(() => validateReviewSet({ ...base(), jobRoleId: ROLE_ML }))).toBe(
      'rubric-role-mismatch',
    );
    expect(
      validationIssuesOf(() =>
        validateReviewSet({ ...base(), rubric: { ...RUBRIC, questions: [] } }),
      ),
    ).toEqual(['questions:empty']);
  });
});
