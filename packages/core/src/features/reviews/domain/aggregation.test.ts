import { describe, expect, it } from 'vitest';
import { invariantOf } from '../../../test-support/assertions';
import { panelScore, candidateScore } from './index';
import { makeReview, uniform } from '../../../test-support/review-builders';
import { REVIEWER_ID } from '../../../test-support/fixtures';

describe('panelScore', () => {
  it('total, mean and median of the Candidate Scores', () => {
    expect(panelScore([32, 16, 24], 'total')).toBe(72);
    expect(panelScore([32, 16, 24], 'mean')).toBe(24);
    expect(panelScore([32, 16, 24], 'median')).toBe(24);
    expect(panelScore([40, 30, 8], 'median')).toBe(30);
    expect(panelScore([40, 30, 8], 'mean')).toBeCloseTo(78 / 3, 12);
    expect(panelScore([10, 20], 'median')).toBe(15);
    expect(invariantOf(() => panelScore([], 'total'))).toBe('no-candidate-scores');
  });
});

describe('candidateScore (aggregation-v2)', () => {
  it('every Review yields a Candidate Score: the total of its question scores', () => {
    expect(candidateScore(makeReview(REVIEWER_ID, 'app-1', uniform(4)), 'aggregation-v2')).toBe(32);
    expect(
      candidateScore(makeReview(REVIEWER_ID, 'app-1', [1, 2, 3, 4, 5, 5, 5, 5]), 'aggregation-v2'),
    ).toBe(30);
  });

  it('a Review of all 1s (no evidence for anything) still has a Candidate Score', () => {
    expect(candidateScore(makeReview(REVIEWER_ID, 'app-1', uniform(1)), 'aggregation-v2')).toBe(8);
  });
});
