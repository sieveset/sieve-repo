import { describe, expect, it } from 'vitest';
import { RUBRIC } from '../../../test-support/review-builders';
import { APP_IDS, R1, R2, R3, reviewsFrom } from '../../../test-support/panel-builders';
import type { PanelAggregation, TieHandling } from '../../../shared/domain';
import { applicationId } from '../../../test-support/fixtures';
import { SCORE_EPSILON, rankApplications, rankingWithout, type RankedApplication } from './index';

describe('ranking', () => {
  it('break-by-spread: Panel Score desc, then smaller spread; equal on both → shared rank', () => {
    const reviews = reviewsFrom({
      r1: [5, 3, 4, 4, 2, 2],
      r2: [5, 3, 4, 2, 2, 2],
      r3: [5, 3, 4, 3, 2, 2],
    });
    const scoring = {
      reviews,
      applicationIds: APP_IDS,
      rubric: RUBRIC,
      aggregationMethodVersion: 'aggregation-v2' as const,
      panelAggregation: 'total' as const,
      tieHandling: 'break-by-spread' as const,
    };
    const r = rankApplications(scoring, [R1, R2, R3]);
    expect(r.ranked.map((x) => x.applicationId)).toEqual(['a1', 'a3', 'a2', 'a4', 'a5', 'a6']);
    expect(r.ranked.map((x) => x.rank)).toEqual([1, 2, 3, 4, 5, 5]);
    expect(r.ranked[1]).toEqual({
      applicationId: 'a3',
      rank: 2,
      panelScore: 96,
      spread: 0,
      min: 32,
      max: 32,
      tied: false,
    });
    expect(r.ranked[3]).toMatchObject({ applicationId: 'a4', min: 16, max: 32, tied: false });
    expect(r.ranked[4]).toMatchObject({ applicationId: 'a5', rank: 5, tied: true });
    const a4 = r.ranked.find((x) => x.applicationId === 'a4');
    expect(a4?.panelScore).toBe(72);
    expect(a4?.spread).toBeCloseTo(8 * Math.sqrt(2 / 3), 12);
    const reversed = rankApplications({ ...scoring, applicationIds: [...APP_IDS].reverse() }, [
      R1,
      R2,
      R3,
    ]);
    expect(reversed.ranked.map((x) => x.applicationId)).toEqual([
      'a1',
      'a3',
      'a2',
      'a4',
      'a5',
      'a6',
    ]);
    expect(SCORE_EPSILON).toBe(1e-9);
  });

  it('equal Panel Scores: smaller spread first', () => {
    const reviews = reviewsFrom({
      r1: [3, 2, 3, 3, 3, 3],
      r2: [3, 4, 3, 3, 3, 3],
      r3: [3, 3, 3, 3, 3, 3],
    });
    const scoring = {
      reviews,
      applicationIds: APP_IDS,
      rubric: RUBRIC,
      aggregationMethodVersion: 'aggregation-v2' as const,
      panelAggregation: 'total' as const,
      tieHandling: 'break-by-spread' as const,
    };
    const r = rankApplications(scoring, [R1, R2, R3]);
    expect(r.ranked.map((x) => x.applicationId)).toEqual(['a1', 'a3', 'a4', 'a5', 'a6', 'a2']);
    // a1, a3–a6 tie on score and spread: competition ranking 1,1,1,1,1 then 6.
    expect(r.ranked.map((x) => x.rank)).toEqual([1, 1, 1, 1, 1, 6]);
    expect(r.ranked.map((x) => x.tied)).toEqual([true, true, true, true, true, false]);
    const keep = rankApplications({ ...scoring, tieHandling: 'keep-ties' }, [R1, R2, R3]);
    // keep-ties ignores spread: all six share rank 1 (display order: applicationId).
    expect(keep.ranked.map((x) => x.rank)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(keep.ranked.map((x) => x.applicationId)).toEqual(['a1', 'a2', 'a3', 'a4', 'a5', 'a6']);
    expect(keep.ranked.find((x) => x.applicationId === 'a2')?.spread).toBeGreaterThan(0);
    const rev = rankApplications({ ...scoring, applicationIds: [...APP_IDS].reverse() }, [
      R1,
      R2,
      R3,
    ]);
    expect(rev.ranked.map((x) => x.applicationId)).toEqual(['a1', 'a3', 'a4', 'a5', 'a6', 'a2']);
  });
});

describe('ranking by Panel Score method', () => {
  const scoring = (panelAggregation: PanelAggregation) => ({
    // a1: two reviewers love it, one outlier hates it; a2: everyone mildly likes it.
    reviews: reviewsFrom({ r1: [5, 4], r2: [5, 4], r3: [1, 4] }),
    applicationIds: [applicationId('a1'), applicationId('a2')],
    rubric: RUBRIC,
    aggregationMethodVersion: 'aggregation-v2' as const,
    panelAggregation,
    tieHandling: 'break-by-spread' as const,
  });

  it('total and mean always give the same order; median can differ (it ignores one outlier)', () => {
    const order = (m: PanelAggregation) =>
      rankApplications(scoring(m), [R1, R2, R3]).ranked.map((x) => x.applicationId);
    expect(order('total')).toEqual(['a2', 'a1']);
    expect(order('mean')).toEqual(['a2', 'a1']);
    expect(order('median')).toEqual(['a1', 'a2']);
    expect(rankApplications(scoring('median'), [R1, R2, R3]).ranked[0]?.panelScore).toBe(40);
    expect(rankApplications(scoring('total'), [R1, R2, R3]).ranked[0]?.panelScore).toBe(96);
  });
});

describe('tie handling', () => {
  // Candidate Scores (uniform reviews ×8): a1 120 / spread 0; a2 and a3 96 with different spreads;
  // a4 and a5 identical (88, same spread); a6 lowest.
  const reviews = reviewsFrom({
    r1: [5, 4, 5, 4, 4, 1],
    r2: [5, 4, 3, 4, 4, 1],
    r3: [5, 4, 4, 3, 3, 1],
  });
  const scoring = (tieHandling: TieHandling) => ({
    reviews,
    applicationIds: APP_IDS,
    rubric: RUBRIC,
    aggregationMethodVersion: 'aggregation-v2' as const,
    panelAggregation: 'total' as const,
    tieHandling,
  });

  it('break-by-spread separates equal scores by agreement; identical ones share a rank', () => {
    const r = rankApplications(scoring('break-by-spread'), [R1, R2, R3]).ranked;
    expect(r.map((x) => [x.applicationId, x.rank])).toEqual([
      ['a1', 1],
      ['a2', 2],
      ['a3', 3],
      ['a4', 4],
      ['a5', 4],
      ['a6', 6],
    ]);
  });

  it('keep-ties shares a rank among equal Panel Scores whatever the spread', () => {
    const r = rankApplications(scoring('keep-ties'), [R1, R2, R3]).ranked;
    expect(r.map((x) => [x.applicationId, x.rank, x.tied])).toEqual([
      ['a1', 1, false],
      ['a2', 2, true],
      ['a3', 2, true],
      ['a4', 4, true],
      ['a5', 4, true],
      ['a6', 6, false],
    ]);
  });

  it('mean Panel Scores tie within a small epsilon', () => {
    const r = rankApplications({ ...scoring('keep-ties'), panelAggregation: 'mean' }, [
      R1,
      R2,
      R3,
    ]).ranked;
    expect(r.find((x) => x.applicationId === 'a3')?.rank).toBe(2);
  });
});

describe('rankingWithout', () => {
  const entry = (id: string, rank: number, tied: boolean): RankedApplication => ({
    applicationId: applicationId(id),
    rank,
    panelScore: 100 - rank,
    spread: 0,
    min: 0,
    max: 0,
    tied,
  });
  const ranked = [
    entry('a1', 1, false),
    entry('a2', 2, true),
    entry('a3', 2, true),
    entry('a4', 4, false),
  ];

  it('recomputes competition ranks and tied among the rest, keeping the order', () => {
    expect(
      rankingWithout(ranked, [applicationId('a2')]).map((r) => [r.applicationId, r.rank, r.tied]),
    ).toEqual([
      ['a1', 1, false],
      ['a3', 2, false],
      ['a4', 3, false],
    ]);
    expect(
      rankingWithout(ranked, [applicationId('a1')]).map((r) => [r.applicationId, r.rank, r.tied]),
    ).toEqual([
      ['a2', 1, true],
      ['a3', 1, true],
      ['a4', 3, false],
    ]);
  });

  it('removing nothing changes nothing', () => {
    expect(rankingWithout(ranked, [])).toEqual(ranked);
  });
});
