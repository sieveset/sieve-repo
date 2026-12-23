// Panel builders for the reviews and delivery domain tests: reviewer ids, uniform Review sets, panel
// evaluation input, trio evaluations and Panel Decision inputs.
import type { ApplicationId, JobPolicy, UserId } from '../shared/domain';
import type {
  BuildPanelDecisionInput,
  PanelEvaluationInput,
  Review,
  Score,
  TrioEvaluation,
} from '../features/reviews/domain';
import {
  POLICY,
  T0,
  applicationId,
  assignmentId,
  jobId,
  panelDecisionId,
  userId,
} from './fixtures';
import { RUBRIC, makeReview, uniform } from './review-builders';

export const [R1, R2, R3, R4, R5] = ['r1', 'r2', 'r3', 'r4', 'r5'].map(userId) as [
  UserId,
  UserId,
  UserId,
  UserId,
  UserId,
];

/** The six-Application pool most panel tests use. */
export const APPS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'];
export const APP_IDS: ApplicationId[] = APPS.map(applicationId);

/**
 * scores[reviewer][appIndex] = the uniform 1..5 score that reviewer gives that app (Candidate Score =
 * 8 × that value), or the eight explicit scores.
 */
export function reviewsFrom(
  scores: Record<string, readonly (Score | readonly Score[])[]>,
): Review[] {
  return Object.entries(scores).flatMap(([reviewer, perApp]) =>
    perApp.map((s, i) =>
      makeReview(userId(reviewer), APPS[i] ?? 'x', typeof s === 'number' ? uniform(s) : s),
    ),
  );
}

/** Panel evaluation input over the six-Application pool with the test POLICY (overridable). */
export const panelInput = (
  reviews: Review[],
  policy: Partial<JobPolicy> = {},
): PanelEvaluationInput => ({
  reviews,
  applicationIds: APP_IDS,
  rubric: RUBRIC,
  policy: { ...POLICY, ...policy },
});

// r1, r2, r4, r5 agree closely; r3 inverts the ranking.
export const AGREE_A = [5, 4, 4, 3, 2, 1] as const;
export const AGREE_B = [5, 5, 4, 3, 2, 1] as const;
export const INVERT = [1, 2, 3, 4, 5, 5] as const;
export const CONCORDANT = reviewsFrom({ r1: AGREE_A, r2: AGREE_B, r3: [5, 4, 3, 3, 2, 2] });
export const DISCORDANT = reviewsFrom({ r1: AGREE_A, r2: AGREE_B, r3: INVERT });

/** A trio evaluation; a null OCCC is flagged no-variance. */
export const trioEvaluation = (
  ids: [UserId, UserId, UserId],
  occc: number | null,
): TrioEvaluation => ({
  reviewerIds: ids,
  occc,
  flags: occc === null ? ['no-variance'] : [],
});
export const INITIAL_TRIO = trioEvaluation([R1, R2, R3], 0.95);

/** A concordant initial-stage Panel Decision input (overridable). */
export const initialDecisionInput = (
  overrides: Partial<BuildPanelDecisionInput> = {},
): BuildPanelDecisionInput => ({
  id: panelDecisionId('pd-1'),
  jobId: jobId('job-1'),
  stage: 'initial',
  decidedAt: T0,
  reviewerIds: [R1, R2, R3],
  initialReviewerIds: [R1, R2, R3],
  reviewerAssignmentIds: [assignmentId('a1'), assignmentId('a2'), assignmentId('a3')],
  trios: [INITIAL_TRIO],
  decidingTrio: INITIAL_TRIO,
  outcome: 'concordant',
  selectionReason: null,
  policy: POLICY,
  ci: { lower: 0.8, upper: 0.99, method: 'bca', seed: 1001, resamples: 2000 },
  ...overrides,
});

/** The ten trios of an expanded panel r1..r5; [r1, r2, r4] (0.91) is the Winning Trio. */
export const TEN_TRIOS: TrioEvaluation[] = [
  trioEvaluation([R1, R2, R3], 0.2),
  trioEvaluation([R1, R2, R4], 0.91),
  trioEvaluation([R1, R2, R5], 0.5),
  trioEvaluation([R1, R3, R4], 0.1),
  trioEvaluation([R1, R3, R5], 0.1),
  trioEvaluation([R1, R4, R5], 0.6),
  trioEvaluation([R2, R3, R4], 0.1),
  trioEvaluation([R2, R3, R5], 0.1),
  trioEvaluation([R2, R4, R5], 0.6),
  trioEvaluation([R3, R4, R5], null),
];

/** An expanded-stage Panel Decision input deciding with the Winning Trio (overridable). */
export const expandedDecisionInput = (
  overrides: Partial<BuildPanelDecisionInput> = {},
): BuildPanelDecisionInput => ({
  ...initialDecisionInput(),
  stage: 'expanded',
  reviewerIds: [R1, R2, R3, R4, R5],
  reviewerAssignmentIds: [1, 2, 3, 4, 5].map((n) => assignmentId(`a${String(n)}`)),
  trios: TEN_TRIOS,
  decidingTrio: TEN_TRIOS[1] ?? null,
  ...overrides,
});
