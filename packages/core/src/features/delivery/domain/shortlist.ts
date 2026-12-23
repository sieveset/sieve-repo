import { InvariantViolationError, type ApplicationId } from '../../../shared/domain';
import {
  shortlistDisclosures,
  shortlistTarget,
  type Disclosure,
  type Job,
  type ShortlistSummary,
} from '../../jobs/domain';
import { rankingWithout, type RankedApplication } from '../../reviews/domain';

export interface ShortlistResult {
  /** Delivered to the Client, best first, with ranks recomputed among the Applications still in the pool. */
  readonly members: readonly RankedApplication[];
  /** The other remaining Applications (stay anonymous), with the same recomputed ranks. */
  readonly passedOver: readonly RankedApplication[];
  /** For the Job's delivery step. */
  readonly summary: ShortlistSummary;
  readonly disclosures: readonly Disclosure[];
}

/**
 * The Shortlist from the deciding panel's final ranking (D31, D32) — no availability reconfirmation.
 * Applications withdrawn after Panel Start vacate their place (the next-ranked move up); members are every
 * remaining Application ranked within the target min(openings + 2, ranked pool), including every Application
 * tied at the cut-off (no cap). InvariantViolationError 'withdrawn-not-in-ranking'.
 */
export function buildShortlist(input: {
  readonly job: Job;
  readonly ranking: readonly RankedApplication[];
  readonly withdrawnApplicationIds: readonly ApplicationId[];
}): ShortlistResult {
  const rankedIds = input.ranking.map((r) => r.applicationId);
  if (input.withdrawnApplicationIds.some((id) => !rankedIds.includes(id))) {
    throw new InvariantViolationError('withdrawn-not-in-ranking');
  }
  const reranked = rankingWithout(input.ranking, input.withdrawnApplicationIds);
  const target = shortlistTarget(input.job, input.ranking.length);
  const members = reranked.filter((r) => r.rank <= target);
  const summary = { shortlistedCount: members.length, target };
  return {
    members,
    passedOver: reranked.filter((r) => r.rank > target),
    summary,
    disclosures: shortlistDisclosures(summary),
  };
}
