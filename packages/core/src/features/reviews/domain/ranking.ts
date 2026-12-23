import type { ApplicationId, UserId } from '../../../shared/domain';
import { panelScore } from './aggregation';
import { candidateScoresFor, type PanelScoringInput } from './agreement/matrix';

export interface RankedApplication {
  readonly applicationId: ApplicationId;
  /** Competition rank (1, 2, 2, 4): Applications equal on the ordering key share a rank. 1 = best. */
  readonly rank: number;
  /** The deciding Reviewers' Candidate Scores combined by the policy's panelAggregation. */
  readonly panelScore: number;
  /** Population standard deviation of those Candidate Scores (lower = more agreement). */
  readonly spread: number;
  readonly min: number;
  readonly max: number;
  /** True when another Application shares this rank. */
  readonly tied: boolean;
}

export interface RankingResult {
  readonly ranked: readonly RankedApplication[];
}

/** Two floats closer than this are treated as equal when ordering. */
export const SCORE_EPSILON = 1e-9;

function compareNumbers(a: number, b: number): number {
  return Math.abs(a - b) < SCORE_EPSILON ? 0 : a - b;
}

/**
 * Ranks every pool Application by the given (deciding) Reviewers, with competition ranking (D31).
 * Ordering key: Panel Score descending; with tieHandling 'break-by-spread' then spread ascending.
 * Applications equal on the key share a rank — never separated by id or chance. Among equal ranks the
 * display order is applicationId ascending (presentation only).
 */
export function rankApplications(
  input: PanelScoringInput,
  reviewerIds: readonly UserId[],
): RankingResult {
  const scored = candidateScoresFor(input, reviewerIds).map(({ applicationId, scores }) => {
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    const variance = scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length;
    return {
      applicationId,
      panelScore: panelScore(scores, input.panelAggregation),
      spread: Math.sqrt(variance),
      min: Math.min(...scores),
      max: Math.max(...scores),
    };
  });
  type Scored = (typeof scored)[number];
  const byRankingKey = (a: Scored, b: Scored): number =>
    compareNumbers(b.panelScore, a.panelScore) ||
    (input.tieHandling === 'break-by-spread' ? compareNumbers(a.spread, b.spread) : 0);
  const ordered = [...scored].sort(
    (a, b) => byRankingKey(a, b) || (a.applicationId < b.applicationId ? -1 : 1),
  );
  return {
    ranked: ordered.map((s) => {
      const ahead = ordered.filter((o) => byRankingKey(o, s) < 0).length;
      const equal = ordered.filter((o) => byRankingKey(o, s) === 0).length;
      return { ...s, rank: ahead + 1, tied: equal > 1 };
    }),
  };
}

/**
 * The ranking without the given Applications, in the same order, with competition ranks and `tied`
 * recomputed among the rest (D31). Equal ranks mean equal on the ordering key, so no re-scoring is needed.
 */
export function rankingWithout(
  ranked: readonly RankedApplication[],
  removed: readonly ApplicationId[],
): readonly RankedApplication[] {
  const remaining = ranked.filter((r) => !removed.includes(r.applicationId));
  return remaining.map((r) => ({
    ...r,
    rank: 1 + remaining.filter((o) => o.rank < r.rank).length,
    tied: remaining.filter((o) => o.rank === r.rank).length > 1,
  }));
}
