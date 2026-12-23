import {
  InvariantViolationError,
  type AgreementMethod,
  type AggregationMethodVersion,
  type PanelAggregation,
  type TieHandling,
  type ApplicationId,
  type QuestionVersionId,
  type UserId,
} from '../../../../shared/domain';
import { candidateScore } from '../aggregation';
import type { Review } from '../review';
import { orderedQuestions, type Rubric } from '../rubric';
import type { ScoreMatrix } from './occc';

/** Everything needed to score a panel. `applicationIds` is the reviewed pool, in a stable order. */
export interface PanelScoringInput {
  /** Accepted Reviews of every Reviewer being evaluated (other Reviews are ignored). */
  readonly reviews: readonly Review[];
  readonly applicationIds: readonly ApplicationId[];
  readonly rubric: Rubric;
  readonly aggregationMethodVersion: AggregationMethodVersion;
  readonly panelAggregation: PanelAggregation;
  readonly tieHandling: TieHandling;
}

/** InvariantViolationError 'missing-review' when a Reviewer has no Review for an Application. */
export function findReview(
  reviews: readonly Review[],
  reviewerId: UserId,
  applicationId: ApplicationId,
): Review {
  const review = reviews.find(
    (r) => r.reviewerId === reviewerId && r.applicationId === applicationId,
  );
  if (review === undefined) {
    throw new InvariantViolationError('missing-review');
  }
  return review;
}

export interface ScoredApplication {
  readonly applicationId: ApplicationId;
  /** Candidate Scores in the same order as the Reviewer ids passed to candidateScoresFor. */
  readonly scores: readonly number[];
}

/**
 * Every pool Application (in pool order) with each given Reviewer's Candidate Score. Every Review yields a
 * Candidate Score (D27), so no Application is ever left out.
 */
export function candidateScoresFor(
  input: PanelScoringInput,
  reviewerIds: readonly UserId[],
): readonly ScoredApplication[] {
  return input.applicationIds.map((applicationId) => ({
    applicationId,
    scores: reviewerIds.map((reviewerId) =>
      candidateScore(
        findReview(input.reviews, reviewerId, applicationId),
        input.aggregationMethodVersion,
      ),
    ),
  }));
}

export interface MatrixRowKey {
  readonly applicationId: ApplicationId;
  /** null for 'candidate' rows; the question for 'item' rows. */
  readonly questionVersionId: QuestionVersionId | null;
}

export interface AgreementMatrix {
  readonly method: AgreementMethod;
  readonly reviewerIds: readonly UserId[];
  readonly rows: ScoreMatrix;
  readonly rowKeys: readonly MatrixRowKey[];
}

/**
 * Builds the concordance input for the given Reviewers (columns in the given order).
 * 'candidate': one row per pool Application; cells = Candidate Scores.
 * 'item': one row per (pool Application × rubric question in displayOrder); cells = raw 1–5 scores.
 */
export function buildAgreementMatrix(
  input: PanelScoringInput,
  reviewerIds: readonly UserId[],
  method: AgreementMethod,
): AgreementMatrix {
  switch (method) {
    case 'candidate': {
      const scored = candidateScoresFor(input, reviewerIds);
      return {
        method,
        reviewerIds,
        rows: scored.map((a) => a.scores),
        rowKeys: scored.map((a) => ({ applicationId: a.applicationId, questionVersionId: null })),
      };
    }
    case 'item': {
      const rows: number[][] = [];
      const rowKeys: MatrixRowKey[] = [];
      for (const applicationId of input.applicationIds) {
        const reviews = reviewerIds.map((r) => findReview(input.reviews, r, applicationId));
        for (const question of orderedQuestions(input.rubric)) {
          rows.push(reviews.map((review) => responseScore(review, question.questionVersionId)));
          rowKeys.push({ applicationId, questionVersionId: question.questionVersionId });
        }
      }
      return { method, reviewerIds, rows, rowKeys };
    }
  }
}

/** InvariantViolationError 'missing-response' when the Review has no Response to the question. */
function responseScore(review: Review, questionVersionId: QuestionVersionId): number {
  const response = review.responses.find((r) => r.questionVersionId === questionVersionId);
  if (response === undefined) {
    throw new InvariantViolationError('missing-response');
  }
  return response.score;
}
