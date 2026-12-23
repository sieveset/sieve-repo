import {
  InvariantViolationError,
  type AggregationMethodVersion,
  type PanelAggregation,
} from '../../../shared/domain';
import type { Review } from './review';

/** aggregation-v2: the total of the Review's 1–5 scores. Every question is always scored (D27, D30). */
function aggregationV2(review: Review): number {
  return review.responses.reduce((acc, r) => acc + r.score, 0);
}

const AGGREGATION_METHODS: Readonly<Record<AggregationMethodVersion, (review: Review) => number>> =
  {
    'aggregation-v2': aggregationV2,
  };

/** One Reviewer's Candidate Score for one Application, by the given versioned Aggregation Method. */
export function candidateScore(review: Review, method: AggregationMethodVersion): number {
  return AGGREGATION_METHODS[method](review);
}

function median(sorted: readonly number[]): number {
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] as number;
  return sorted.length % 2 === 1 ? upper : ((sorted[mid - 1] as number) + upper) / 2;
}

/**
 * The Panel Score: the deciding Reviewers' Candidate Scores combined by the Job Policy's
 * `panelAggregation` — 'total' (sum), 'mean' or 'median'. InvariantViolationError 'no-candidate-scores'
 * for an empty list.
 */
export function panelScore(candidateScores: readonly number[], method: PanelAggregation): number {
  if (candidateScores.length === 0) {
    throw new InvariantViolationError('no-candidate-scores');
  }
  const total = candidateScores.reduce((acc, s) => acc + s, 0);
  switch (method) {
    case 'total':
      return total;
    case 'mean':
      return total / candidateScores.length;
    case 'median':
      return median([...candidateScores].sort((a, b) => a - b));
  }
}
