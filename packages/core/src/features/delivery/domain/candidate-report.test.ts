import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { RUBRIC, makeReview } from '../../../test-support/review-builders';
import type { UserId } from '../../../shared/domain';
import { invariantOf } from '../../../test-support/assertions';
import {
  POLICY,
  applicationId,
  assignmentId,
  at,
  jobId,
  panelDecisionId,
  userId,
} from '../../../test-support/fixtures';
import {
  buildPanelDecision,
  type PanelDecision,
  type RankedApplication,
} from '../../reviews/domain';
import { applicationIn } from '../../../test-support/application-builders';
import { buildCandidateReport, buildShortlist } from './index';

describe('buildCandidateReport', () => {
  const [R1, R2, R3] = ['r1', 'r2', 'r3'].map(userId) as [UserId, UserId, UserId];
  const TRIO = { reviewerIds: [R1, R2, R3] as const, occc: 0.82, flags: [] };
  const decision = (stage: 'initial' | 'expanded' = 'initial'): PanelDecision =>
    buildPanelDecision({
      id: panelDecisionId('pd-1'),
      jobId: jobId('job-1'),
      stage,
      decidedAt: at(11),
      reviewerIds: stage === 'initial' ? [R1, R2, R3] : [R1, R2, R3, userId('r4'), userId('r5')],
      initialReviewerIds: [R1, R2, R3],
      reviewerAssignmentIds: (stage === 'initial' ? [1, 2, 3] : [1, 2, 3, 4, 5]).map((n) =>
        assignmentId(`asg-${String(n)}`),
      ),
      trios:
        stage === 'initial'
          ? [TRIO]
          : Array.from({ length: 10 }, (_, i) => (i === 0 ? TRIO : { ...TRIO, occc: 0.1 })),
      decidingTrio: TRIO,
      outcome: 'concordant',
      selectionReason: null,
      policy: POLICY,
      ci: { lower: 0.7, upper: 0.9, method: 'bca', seed: 1001, resamples: 2000 },
    });
  const reviews = [
    makeReview(R2, 'app-1', [4, 4, 4, 1, 5, 5, 5, 5]),
    makeReview(R1, 'app-1', [5, 4, 3, 1, 5, 5, 5, 5]),
    makeReview(R3, 'app-1', [3, 4, 5, 2, 5, 5, 5, 4]),
  ];
  const member: RankedApplication = {
    applicationId: applicationId('app-1'),
    rank: 2,
    panelScore: 33 + 33 + 33,
    spread: 0,
    min: 33,
    max: 33,
    tied: true,
  };
  const input = (overrides: Partial<Parameters<typeof buildCandidateReport>[0]> = {}) => ({
    job: jobIn('delivered', { disclosures: ['tied-at-cutoff'] }),
    rubric: RUBRIC,
    decision: decision(),
    application: applicationIn('shortlisted', { id: applicationId('app-1') }),
    member,
    reviews,
    pool: { qualifiedPoolSize: 9, applicantsScreened: 23 },
    ...overrides,
  });

  it('rank, Panel Score with its scale, labelled reviewer scores, spread', () => {
    const r = buildCandidateReport(input());
    expect(r).toMatchObject({
      applicationId: 'app-1',
      rank: 2,
      tied: true,
      panelScore: { value: 99, method: 'total', max: 120 },
      reviewers: [
        { label: 'A', candidateScore: 33 },
        { label: 'B', candidateScore: 33 },
        { label: 'C', candidateScore: 33 },
      ],
      spread: 0,
      min: 33,
      max: 33,
      narrative: null,
      disclosures: ['tied-at-cutoff'],
    });
    expect(r).not.toHaveProperty('reviewerIds');
    expect(JSON.stringify(r)).not.toContain('"r1"');
  });

  it('a tie broken by a withdrawal is not reported as tied', () => {
    const other = { ...member, applicationId: applicationId('app-2') };
    const shortlist = buildShortlist({
      job: jobIn('in-review'),
      ranking: [
        { ...member, rank: 1 },
        { ...other, rank: 1 },
      ],
      withdrawnApplicationIds: [other.applicationId],
    });
    const r = buildCandidateReport(input({ member: shortlist.members[0] as RankedApplication }));
    expect(r).toMatchObject({ rank: 1, tied: false });
  });

  it('per question: every labelled score and justification, with total / mean / median / spread', () => {
    const q1 = buildCandidateReport(input()).questions[0];
    expect(q1).toEqual({
      questionVersionId: 'q1',
      competency: 'Competency 1',
      responses: [
        { label: 'A', score: 5, justification: 'The evidence package supports this score.' },
        { label: 'B', score: 4, justification: 'The evidence package supports this score.' },
        { label: 'C', score: 3, justification: 'The evidence package supports this score.' },
      ],
      total: 12,
      mean: 4,
      median: 4,
      spread: Math.sqrt(2 / 3),
    });
    const q4 = buildCandidateReport(input()).questions[3];
    expect(q4).toMatchObject({ total: 4, median: 1 });
    expect(q4?.mean).toBeCloseTo(4 / 3, 12);
    expect(buildCandidateReport(input()).questions).toHaveLength(8);
  });

  it('panel and pipeline facts', () => {
    const r = buildCandidateReport(input());
    expect(r.panel).toEqual({
      occc: 0.82,
      threshold: 0.7,
      concordant: true,
      expanded: false,
      ci: { lower: 0.7, upper: 0.9 },
    });
    expect(r.pipeline).toEqual({
      qualifiedPoolSize: 9,
      applicantsScreened: 23,
      knowledgeScore: 8,
      questionCount: 10,
    });
    expect(buildCandidateReport(input({ decision: decision('expanded') })).panel.expanded).toBe(
      true,
    );
    const mean = buildCandidateReport(
      input({
        job: jobIn('delivered', { policy: { ...POLICY, panelAggregation: 'mean' } }),
        member: { ...member, panelScore: 33 },
      }),
    );
    expect(mean.panelScore).toEqual({ value: 33, method: 'mean', max: 40 });
  });

  it('refuses anything that could leak beyond the deciding trio or a shortlisted Application', () => {
    const outsider = makeReview(userId('r4'), 'app-1', [3, 3, 3, 3, 3, 3, 3, 3]);
    expect(
      invariantOf(() => buildCandidateReport(input({ reviews: [...reviews.slice(1), outsider] }))),
    ).toBe('review-not-from-deciding-reviewer');
    expect(invariantOf(() => buildCandidateReport(input({ reviews: reviews.slice(1) })))).toBe(
      'deciding-review-missing',
    );
    const other = makeReview(R1, 'app-2', [3, 3, 3, 3, 3, 3, 3, 3]);
    expect(
      invariantOf(() => buildCandidateReport(input({ reviews: [other, ...reviews.slice(1)] }))),
    ).toBe('review-for-other-application');
    expect(
      invariantOf(() =>
        buildCandidateReport(
          input({ application: applicationIn('not-shortlisted', { id: applicationId('app-1') }) }),
        ),
      ),
    ).toBe('application-not-shortlisted');
    expect(
      invariantOf(() =>
        buildCandidateReport(
          input({ member: { ...member, applicationId: applicationId('app-9') } }),
        ),
      ),
    ).toBe('member-application-mismatch');
    expect(
      invariantOf(() =>
        buildCandidateReport(input({ decision: { ...decision(), decidingReviewerIds: [] } })),
      ),
    ).toBe('no-deciding-trio');
    expect(
      invariantOf(() => buildCandidateReport(input({ decision: { ...decision(), trios: [] } }))),
    ).toBe('deciding-trio-not-evaluated');
  });

  it('a decision without a confidence interval reports none', () => {
    expect(
      buildCandidateReport(input({ decision: { ...decision(), ci: null } })).panel.ci,
    ).toBeNull();
  });
});
