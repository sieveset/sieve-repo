import { computeOCCC, multipleReviewersOCCC } from '@sieve/occc';
import { InvariantViolationError } from '../../../../shared/domain';

/** Rows = subjects (Applications or Application×question items), columns = the 3 Reviewers of a trio. */
export type ScoreMatrix = readonly (readonly number[])[];

export type OcccFlag = 'no-variance';

export interface OcccPointEstimate {
  /** null when the statistic is not a finite number (e.g. every cell equal → 0/0). */
  readonly value: number | null;
  readonly flags: readonly OcccFlag[];
}

export interface OcccInterval {
  readonly lower: number | null;
  readonly upper: number | null;
}

/**
 * Throws InvariantViolationError: 'occc-matrix-too-few-rows' (< 2 rows),
 * 'occc-matrix-must-have-3-columns', 'occc-matrix-not-rectangular', 'occc-matrix-non-finite'.
 */
function validateMatrix(matrix: ScoreMatrix): void {
  if (matrix.length < 2) {
    throw new InvariantViolationError('occc-matrix-too-few-rows');
  }
  const width = (matrix[0] as readonly number[]).length;
  if (width !== 3) {
    throw new InvariantViolationError('occc-matrix-must-have-3-columns');
  }
  for (const row of matrix) {
    if (row.length !== width) {
      throw new InvariantViolationError('occc-matrix-not-rectangular');
    }
    if (row.some((cell) => !Number.isFinite(cell))) {
      throw new InvariantViolationError('occc-matrix-non-finite');
    }
  }
}

function toMutable(matrix: ScoreMatrix): number[][] {
  return matrix.map((row) => [...row]);
}

/**
 * OCCC point estimate for a trio, via the ported library's multipleReviewersOCCC (no bootstrap).
 * This is the ONLY value any panel decision reads.
 */
export function occcPointEstimate(matrix: ScoreMatrix): OcccPointEstimate {
  validateMatrix(matrix);
  const value = multipleReviewersOCCC(toMutable(matrix));
  return Number.isFinite(value) ? { value, flags: [] } : { value: null, flags: ['no-variance'] };
}

export interface OcccIntervalOptions {
  readonly seed?: number;
  readonly resamples?: number;
  readonly confLevel?: number;
}

/**
 * BCa bootstrap confidence interval for the deciding trio only (research metadata; never used to decide).
 * Defaults: seed 1001, 2000 resamples, 95%. Non-finite limits are returned as null.
 */
export function occcConfidenceInterval(
  matrix: ScoreMatrix,
  options: OcccIntervalOptions = {},
): OcccInterval {
  validateMatrix(matrix);
  const result = computeOCCC(
    {
      candidates: matrix.map((row, index) => ({
        candidateId: `r${String(index)}`,
        scores: [...row],
      })),
    },
    options.confLevel ?? 0.95,
    'y',
    'bca',
    options.seed ?? 1001,
    options.resamples ?? 2000,
  );
  const lower = result.boot_ci_lower;
  const upper = result.boot_ci_upper;
  return {
    lower: lower !== null && Number.isFinite(lower) ? lower : null,
    upper: upper !== null && Number.isFinite(upper) ? upper : null,
  };
}
