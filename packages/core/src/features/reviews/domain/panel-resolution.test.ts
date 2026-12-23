import { multipleReviewersOCCC } from '@sieve/occc';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { RUBRIC } from '../../../test-support/review-builders';
import {
  AGREE_A,
  AGREE_B,
  APP_IDS,
  CONCORDANT,
  DISCORDANT,
  INVERT,
  R1,
  R2,
  R3,
  R4,
  R5,
  panelInput,
  reviewsFrom,
} from '../../../test-support/panel-builders';
import { guardViolationsOf, invariantOf } from '../../../test-support/assertions';
import { applicationId } from '../../../test-support/fixtures';
import type { UserId } from '../../../shared/domain';
import {
  TRIO_TIE_EPSILON,
  agreementMatrixForTrio,
  evaluateExpandedPanel,
  evaluateInitialPanel,
  evaluateTrio,
  rankApplications,
  rankingForSelectedTrio,
  selectDecidingTrio,
  trioCombinations,
  isSameTrio,
  type TrioEvaluation,
} from './index';

function occcOf(rows: number[][]): number {
  return multipleReviewersOCCC(rows);
}

describe('trios', () => {
  it('trioCombinations: C(5,3) = 10 sorted trios in lexicographic order', () => {
    const trios = trioCombinations([R5, R3, R1, R4, R2]);
    expect(trios).toHaveLength(10);
    expect(trios[0]).toEqual([R1, R2, R3]);
    expect(trios[9]).toEqual([R3, R4, R5]);
    expect(trioCombinations([R3, R2, R1])).toEqual([[R1, R2, R3]]);
  });

  it('evaluateTrio sorts ids and computes the OCCC on the policy matrix', () => {
    const t = evaluateTrio(panelInput(CONCORDANT), [R3, R2, R1]);
    expect(t.reviewerIds).toEqual([R1, R2, R3]);
    expect(t.flags).toEqual([]);
    const rows = agreementMatrixForTrio(panelInput(CONCORDANT), [R1, R2, R3]).rows.map((r) => [
      ...r,
    ]);
    expect(t.occc).toBe(occcOf(rows));
    const item = evaluateTrio(panelInput(CONCORDANT, { agreementMethod: 'item' }), [R1, R2, R3]);
    expect(item.occc).not.toBe(t.occc);
  });

  it('flags no-variance: identical scores, or a matrix with fewer than 2 rows', () => {
    const flat = reviewsFrom({
      r1: [3, 3, 3, 3, 3, 3],
      r2: [3, 3, 3, 3, 3, 3],
      r3: [3, 3, 3, 3, 3, 3],
    });
    expect(evaluateTrio(panelInput(flat), [R1, R2, R3])).toEqual({
      reviewerIds: [R1, R2, R3],
      occc: null,
      flags: ['no-variance'],
    });
    expect(
      evaluateTrio({ ...panelInput(CONCORDANT), applicationIds: [applicationId('a1')] }, [
        R1,
        R2,
        R3,
      ]).flags,
    ).toEqual(['no-variance']);
  });
});

describe('initial panel', () => {
  it('concordant (OCCC >= threshold) → ranking of the three', () => {
    const r = evaluateInitialPanel(panelInput(CONCORDANT), [R1, R2, R3]);
    expect(r.kind).toBe('concordant');
    if (r.kind !== 'concordant') throw new Error('unreachable');
    expect(r.trio.occc ?? 0).toBeGreaterThanOrEqual(0.7);
    expect(r.ranking[0]?.applicationId).toBe('a1');
  });

  it('exactly at the threshold is concordant; just above the OCCC is not', () => {
    const occc = evaluateTrio(panelInput(CONCORDANT), [R1, R2, R3]).occc ?? 0;
    expect(
      evaluateInitialPanel(panelInput(CONCORDANT, { occcThreshold: occc }), [R1, R2, R3]).kind,
    ).toBe('concordant');
    expect(
      evaluateInitialPanel(panelInput(CONCORDANT, { occcThreshold: Math.min(1, occc + 1e-6) }), [
        R1,
        R2,
        R3,
      ]).kind,
    ).toBe('expand');
  });

  it('discordant → expand; no-variance → expand', () => {
    expect(evaluateInitialPanel(panelInput(DISCORDANT), [R1, R2, R3]).kind).toBe('expand');
    const flat = reviewsFrom({
      r1: [3, 3, 3, 3, 3, 3],
      r2: [3, 3, 3, 3, 3, 3],
      r3: [3, 3, 3, 3, 3, 3],
    });
    const r = evaluateInitialPanel(panelInput(flat), [R1, R2, R3]);
    expect(r.kind).toBe('expand');
    expect(r.trio.flags).toEqual(['no-variance']);
  });

  it('needs exactly 3 distinct reviewers', () => {
    expect(invariantOf(() => evaluateInitialPanel(panelInput(CONCORDANT), [R1, R2]))).toBe(
      'initial-panel-needs-3-reviewers',
    );
    expect(invariantOf(() => evaluateInitialPanel(panelInput(CONCORDANT), [R1, R1, R2]))).toBe(
      'initial-panel-needs-3-reviewers',
    );
  });
});

describe('expanded panel and the Winning Trio', () => {
  const EXPANDED = reviewsFrom({
    r1: AGREE_A,
    r2: AGREE_B,
    r3: INVERT,
    r4: [5, 4, 4, 3, 2, 2],
    r5: [4, 5, 3, 3, 1, 1],
  });

  it('evaluates all 10 trios and adopts the highest OCCC trio (argmax)', () => {
    const r = evaluateExpandedPanel(panelInput(EXPANDED), [R1, R2, R3, R4, R5]);
    expect(r.trios).toHaveLength(10);
    const best = [...r.trios]
      .filter((t) => t.occc !== null)
      .sort((a, b) => (b.occc ?? 0) - (a.occc ?? 0))[0];
    expect(r.decidingTrio).toBe(best);
    expect(r.decidingTrio.reviewerIds).not.toContain(R3);
    expect(r.kind).toBe('concordant');
    const ranking = rankApplications(
      {
        reviews: EXPANDED,
        applicationIds: APP_IDS,
        rubric: RUBRIC,
        aggregationMethodVersion: 'aggregation-v2',
        panelAggregation: 'total',
        tieHandling: 'break-by-spread',
      },
      r.decidingTrio.reviewerIds,
    );
    expect(r.ranking).toEqual(ranking.ranked);
    for (const t of r.trios) {
      const rows = agreementMatrixForTrio(panelInput(EXPANDED), t.reviewerIds).rows.map((row) => [
        ...row,
      ]);
      expect(t.occc).toBe(occcOf(rows));
    }
  });

  it('winning trio below threshold → inconclusive', () => {
    const r = evaluateExpandedPanel(panelInput(EXPANDED, { occcThreshold: 1 }), [
      R1,
      R2,
      R3,
      R4,
      R5,
    ]);
    expect(r.kind).toBe('inconclusive');
  });

  it('exact OCCC ties are broken by the smallest reviewer-id tuple', () => {
    const twins = reviewsFrom({ r1: AGREE_A, r2: AGREE_B, r3: INVERT, r4: AGREE_A, r5: AGREE_B });
    const r = evaluateExpandedPanel(panelInput(twins), [R5, R4, R3, R2, R1]);
    const best = r.decidingTrio.occc ?? 0;
    const top = r.trios.filter(
      (t) => t.occc !== null && Math.abs(t.occc - best) < TRIO_TIE_EPSILON,
    );
    expect(top.length).toBeGreaterThan(1);
    expect(r.decidingTrio.reviewerIds.join()).toBe(
      [...top.map((t) => t.reviewerIds.join())].sort()[0],
    );
  });

  it('when no trio has a finite OCCC, the lexicographically first trio decides (inconclusive)', () => {
    const flat = reviewsFrom({
      r1: [3, 3, 3, 3, 3, 3],
      r2: [3, 3, 3, 3, 3, 3],
      r3: [3, 3, 3, 3, 3, 3],
      r4: [3, 3, 3, 3, 3, 3],
      r5: [3, 3, 3, 3, 3, 3],
    });
    const r = evaluateExpandedPanel(panelInput(flat), [R1, R2, R3, R4, R5]);
    expect(r.kind).toBe('inconclusive');
    expect(r.decidingTrio.reviewerIds).toEqual([R1, R2, R3]);
    expect(r.ranking).toHaveLength(6);
  });

  it('selectDecidingTrio ordering rules', () => {
    const t = (
      ids: [UserId, UserId, UserId],
      occc: number | null,
      flags: TrioEvaluation['flags'] = [],
    ): TrioEvaluation => ({ reviewerIds: ids, occc, flags });
    expect(selectDecidingTrio([t([R2, R3, R4], 0.8), t([R1, R2, R3], 0.9)]).occc).toBe(0.9);
    expect(selectDecidingTrio([t([R2, R3, R4], 0.9), t([R1, R2, R3], 0.9)]).reviewerIds).toEqual([
      R1,
      R2,
      R3,
    ]);
    expect(
      selectDecidingTrio([t([R1, R2, R3], 0.9), t([R2, R3, R4], 0.9 + 1e-13)]).reviewerIds,
    ).toEqual([R1, R2, R3]);
    expect(
      selectDecidingTrio([t([R2, R3, R4], null, ['no-variance']), t([R1, R2, R4], 0.1)])
        .reviewerIds,
    ).toEqual([R1, R2, R4]);
    expect(
      selectDecidingTrio([
        t([R2, R3, R4], null, ['no-variance']),
        t([R1, R2, R4], null, ['no-variance']),
      ]).reviewerIds,
    ).toEqual([R1, R2, R4]);
  });

  it('property: the Winning Trio is the argmax of all 10 trios, ties to the smallest reviewer ids', () => {
    const trios = trioCombinations([R1, R2, R3, R4, R5]);
    // OCCC in hundredths, so values are either equal or far apart relative to TRIO_TIE_EPSILON.
    const occc = fc.option(
      fc.integer({ min: -100, max: 100 }).map((n) => n / 100),
      { nil: null },
    );
    const key = (t: TrioEvaluation): string => t.reviewerIds.join('|');
    fc.assert(
      fc.property(
        fc.array(occc, { minLength: 10, maxLength: 10 }),
        fc.shuffledSubarray([...trios.keys()], { minLength: 10, maxLength: 10 }),
        (values, order) => {
          const evaluated = order.map((i): TrioEvaluation => ({
            reviewerIds: trios[i] as (typeof trios)[number],
            occc: values[i] ?? null,
            flags: values[i] === null ? ['no-variance'] : [],
          }));
          const finite = evaluated.filter((t) => t.occc !== null);
          const best = Math.max(...finite.map((t) => t.occc as number));
          const candidates = finite.length > 0 ? finite.filter((t) => t.occc === best) : evaluated;
          const expected = [...candidates].sort((a, b) => (key(a) < key(b) ? -1 : 1))[0];
          expect(selectDecidingTrio(evaluated)).toBe(expected);
        },
      ),
    );
  });

  it('isSameTrio compares the Reviewers in any order', () => {
    expect(isSameTrio([R3, R1, R2], [R1, R2, R3])).toBe(true);
    expect(isSameTrio([R1, R2, R4], [R1, R2, R3])).toBe(false);
  });

  it('needs exactly 5 distinct reviewers', () => {
    expect(invariantOf(() => evaluateExpandedPanel(panelInput(EXPANDED), [R1, R2, R3, R4]))).toBe(
      'expanded-panel-needs-5-reviewers',
    );
  });

  it('rankingForSelectedTrio (admin select-trio)', () => {
    const r = rankingForSelectedTrio(panelInput(EXPANDED), [R1, R2, R3, R4, R5], [R3, R4, R5]);
    expect(r.trio.reviewerIds).toEqual([R3, R4, R5]);
    expect(r.ranking).toHaveLength(6);
    expect(
      guardViolationsOf(() =>
        rankingForSelectedTrio(panelInput(EXPANDED), [R1, R2, R3, R4, R5], [R1, R1, R2]),
      ),
    ).toEqual(['trio-not-eligible']);
    expect(
      guardViolationsOf(() =>
        rankingForSelectedTrio(panelInput(EXPANDED), [R1, R2, R3, R4, R5], [R1, R2]),
      ),
    ).toEqual(['trio-not-eligible']);
    expect(
      guardViolationsOf(() =>
        rankingForSelectedTrio(panelInput(EXPANDED), [R1, R2, R3], [R1, R2, R4]),
      ),
    ).toEqual(['trio-not-eligible']);
    expect(
      rankingForSelectedTrio(panelInput(EXPANDED), [R1, R2, R3, R4, R5], [R5, R4, R3]).trio
        .reviewerIds,
    ).toEqual([R3, R4, R5]);
  });
});
