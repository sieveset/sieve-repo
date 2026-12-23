import { describe, expect, it } from 'vitest';
import { RUBRIC } from '../../../../test-support/review-builders';
import {
  AGREE_A,
  AGREE_B,
  APP_IDS,
  CONCORDANT,
  R1,
  R2,
  R3,
  R4,
  reviewsFrom,
} from '../../../../test-support/panel-builders';
import { invariantOf } from '../../../../test-support/assertions';
import { applicationId } from '../../../../test-support/fixtures';
import { buildAgreementMatrix, findReview, type Review } from '../index';

describe('matrices', () => {
  it('findReview', () => {
    expect(findReview(CONCORDANT, R1, applicationId('a1')).reviewerId).toBe(R1);
    expect(invariantOf(() => findReview(CONCORDANT, R4, applicationId('a1')))).toBe(
      'missing-review',
    );
  });

  it('candidate matrix: one row per pool Application, columns in the given reviewer order', () => {
    const m = buildAgreementMatrix(
      {
        reviews: CONCORDANT,
        applicationIds: APP_IDS,
        rubric: RUBRIC,
        aggregationMethodVersion: 'aggregation-v2',
        panelAggregation: 'total',
        tieHandling: 'break-by-spread',
      },
      [R3, R1, R2],
      'candidate',
    );
    expect(m.method).toBe('candidate');
    expect(m.reviewerIds).toEqual([R3, R1, R2]);
    expect(m.rows).toHaveLength(6);
    expect(m.rows[0]).toEqual([40, 40, 40]);
    expect(m.rows[5]).toEqual([16, 8, 8]);
    expect(m.rowKeys[0]).toEqual({ applicationId: 'a1', questionVersionId: null });
  });

  it('an Application scored 1 on everything by one reviewer is still a row (never excluded)', () => {
    const reviews = reviewsFrom({ r1: [1, 4, 4, 3, 2, 1], r2: AGREE_B, r3: AGREE_A });
    const m = buildAgreementMatrix(
      {
        reviews,
        applicationIds: APP_IDS,
        rubric: RUBRIC,
        aggregationMethodVersion: 'aggregation-v2',
        panelAggregation: 'total',
        tieHandling: 'break-by-spread',
      },
      [R1, R2, R3],
      'candidate',
    );
    expect(m.rows).toHaveLength(6);
    expect(m.rows[0]).toEqual([8, 40, 40]);
  });

  it('item matrix: one row per pool Application × rubric question, in display order', () => {
    const reviews = reviewsFrom({
      r1: [[5, 4, 5, 4, 5, 4, 5, 1], 4, 4, 3, 2, 1],
      r2: AGREE_B,
      r3: AGREE_A,
    });
    const m = buildAgreementMatrix(
      {
        reviews,
        applicationIds: APP_IDS,
        rubric: RUBRIC,
        aggregationMethodVersion: 'aggregation-v2',
        panelAggregation: 'total',
        tieHandling: 'break-by-spread',
      },
      [R1, R2, R3],
      'item',
    );
    expect(m.rows).toHaveLength(6 * 8);
    expect(m.rows[0]).toEqual([5, 5, 5]);
    expect(m.rows[1]).toEqual([4, 5, 5]);
    expect(m.rows[7]).toEqual([1, 5, 5]);
    expect(m.rowKeys[1]).toEqual({ applicationId: 'a1', questionVersionId: 'q2' });
    expect(m.rowKeys[8]).toEqual({ applicationId: 'a2', questionVersionId: 'q1' });
  });

  it('item matrix: a Review without a Response to a rubric question is corrupt data', () => {
    const [first, ...rest] = reviewsFrom({ r1: AGREE_A, r2: AGREE_B, r3: AGREE_A });
    const truncated = { ...(first as Review), responses: (first as Review).responses.slice(1) };
    expect(
      invariantOf(() =>
        buildAgreementMatrix(
          {
            reviews: [truncated, ...rest],
            applicationIds: APP_IDS,
            rubric: RUBRIC,
            aggregationMethodVersion: 'aggregation-v2',
            panelAggregation: 'total',
            tieHandling: 'break-by-spread',
          },
          [R1, R2, R3],
          'item',
        ),
      ),
    ).toBe('missing-response');
  });
});
