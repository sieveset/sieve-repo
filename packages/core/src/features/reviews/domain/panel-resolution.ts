import {
  GuardViolationError,
  InvariantViolationError,
  type JobPolicy,
  type UserId,
} from '../../../shared/domain';
import {
  buildAgreementMatrix,
  type AgreementMatrix,
  type PanelScoringInput,
} from './agreement/matrix';
import { occcPointEstimate } from './agreement/occc';
import { rankApplications, type RankedApplication } from './ranking';
import type { Review } from './review';
import type { Rubric } from './rubric';

export type Trio = readonly [UserId, UserId, UserId];

export type TrioFlag = 'no-variance';

export interface TrioEvaluation {
  /** Sorted ascending. */
  readonly reviewerIds: Trio;
  /** null when flagged. */
  readonly occc: number | null;
  readonly flags: readonly TrioFlag[];
}

/** The data a panel decision needs. `policy` is the Job's frozen policy. */
export interface PanelEvaluationInput {
  readonly reviews: readonly Review[];
  readonly applicationIds: PanelScoringInput['applicationIds'];
  readonly rubric: Rubric;
  readonly policy: JobPolicy;
}

/** Winning-trio OCCC values closer than this are ties (broken by reviewer ids). */
export const TRIO_TIE_EPSILON = 1e-12;

function scoringInput(input: PanelEvaluationInput): PanelScoringInput {
  return {
    reviews: input.reviews,
    applicationIds: input.applicationIds,
    rubric: input.rubric,
    aggregationMethodVersion: input.policy.aggregationMethodVersion,
    panelAggregation: input.policy.panelAggregation,
    tieHandling: input.policy.tieHandling,
  };
}

function sortedTrio(ids: readonly UserId[]): Trio {
  const sorted = [...ids].sort();
  return [sorted[0] as UserId, sorted[1] as UserId, sorted[2] as UserId];
}

function reviewerIdsKey(ids: readonly UserId[]): string {
  return [...ids].sort().join('\u0000');
}

/** True when both name the same Reviewers, in any order. */
export function isSameTrio(a: readonly UserId[], b: readonly UserId[]): boolean {
  return reviewerIdsKey(a) === reviewerIdsKey(b);
}

/** All C(n,3) trios of the given Reviewer ids, each sorted, in lexicographic order. */
export function trioCombinations(reviewerIds: readonly UserId[]): readonly Trio[] {
  const ids = [...reviewerIds].sort();
  const trios: Trio[] = [];
  for (let i = 0; i < ids.length; i += 1) {
    for (let j = i + 1; j < ids.length; j += 1) {
      for (let k = j + 1; k < ids.length; k += 1) {
        trios.push([ids[i] as UserId, ids[j] as UserId, ids[k] as UserId]);
      }
    }
  }
  return trios;
}

/** The concordance input for one trio (used for the CI of the deciding trio). */
export function agreementMatrixForTrio(input: PanelEvaluationInput, trio: Trio): AgreementMatrix {
  return buildAgreementMatrix(scoringInput(input), trio, input.policy.agreementMethod);
}

/**
 * Evaluates one trio: the OCCC point estimate on the policy's Agreement Method matrix; flag 'no-variance'
 * when it is not finite or the matrix has fewer than 2 rows.
 */
export function evaluateTrio(
  input: PanelEvaluationInput,
  reviewerIds: readonly UserId[],
): TrioEvaluation {
  const trio = sortedTrio(reviewerIds);
  const matrix = agreementMatrixForTrio(input, trio);
  if (matrix.rows.length < 2) {
    return { reviewerIds: trio, occc: null, flags: ['no-variance'] };
  }
  const estimate = occcPointEstimate(matrix.rows);
  return { reviewerIds: trio, occc: estimate.value, flags: estimate.flags };
}

/** The trio's OCCC point estimate met the threshold (a flagged trio never does). */
export function isConcordant(trio: TrioEvaluation, threshold: number): boolean {
  return trio.occc !== null && trio.occc >= threshold;
}

function rankingFor(input: PanelEvaluationInput, trio: Trio): readonly RankedApplication[] {
  return rankApplications(scoringInput(input), trio).ranked;
}

function assertDistinct(ids: readonly UserId[], count: number, invariant: string): void {
  if (ids.length !== count || new Set(ids).size !== count) {
    throw new InvariantViolationError(invariant);
  }
}

export type InitialPanelResult =
  | {
      readonly kind: 'concordant';
      readonly trio: TrioEvaluation;
      readonly ranking: readonly RankedApplication[];
    }
  | { readonly kind: 'expand'; readonly trio: TrioEvaluation };

/**
 * Decision for the initial three Reviewers: OCCC >= threshold → 'concordant' with the ranking; otherwise
 * (below threshold or no-variance) → 'expand'.
 * InvariantViolationError 'initial-panel-needs-3-reviewers'.
 */
export function evaluateInitialPanel(
  input: PanelEvaluationInput,
  reviewerIds: readonly UserId[],
): InitialPanelResult {
  assertDistinct(reviewerIds, 3, 'initial-panel-needs-3-reviewers');
  const trio = evaluateTrio(input, reviewerIds);
  if (isConcordant(trio, input.policy.occcThreshold)) {
    return { kind: 'concordant', trio, ranking: rankingFor(input, trio.reviewerIds) };
  }
  return { kind: 'expand', trio };
}

export interface ExpandedPanelResult {
  readonly kind: 'concordant' | 'inconclusive';
  readonly trios: readonly TrioEvaluation[];
  readonly decidingTrio: TrioEvaluation;
  readonly ranking: readonly RankedApplication[];
}

/**
 * Picks the deciding trio of an expanded panel: among trios with a finite OCCC, the highest OCCC
 * (ties, |Δ| < TRIO_TIE_EPSILON → smallest reviewer-id tuple); when no trio has a finite OCCC, the
 * lexicographically smallest trio.
 */
export function selectDecidingTrio(trios: readonly TrioEvaluation[]): TrioEvaluation {
  const byReviewerIds = (a: TrioEvaluation, b: TrioEvaluation): number =>
    reviewerIdsKey(a.reviewerIds) < reviewerIdsKey(b.reviewerIds) ? -1 : 1;
  const finite = trios.filter((t) => t.occc !== null);
  if (finite.length > 0) {
    return [...finite].sort((a, b) => {
      const diff = (b.occc as number) - (a.occc as number);
      return Math.abs(diff) >= TRIO_TIE_EPSILON ? diff : byReviewerIds(a, b);
    })[0] as TrioEvaluation;
  }
  return [...trios].sort(byReviewerIds)[0] as TrioEvaluation;
}

/**
 * Evaluates all C(5,3) = 10 trios of an expanded panel and decides: 'concordant' when the deciding trio's
 * OCCC >= threshold (Winning Trio), otherwise 'inconclusive'. The ranking always comes from the deciding
 * trio's Reviews only. InvariantViolationError 'expanded-panel-needs-5-reviewers'.
 */
export function evaluateExpandedPanel(
  input: PanelEvaluationInput,
  reviewerIds: readonly UserId[],
): ExpandedPanelResult {
  assertDistinct(reviewerIds, 5, 'expanded-panel-needs-5-reviewers');
  const trios = trioCombinations(reviewerIds).map((trio) => evaluateTrio(input, trio));
  const decidingTrio = selectDecidingTrio(trios);
  const ranking = rankingFor(input, decidingTrio.reviewerIds);
  const kind = isConcordant(decidingTrio, input.policy.occcThreshold)
    ? 'concordant'
    : 'inconclusive';
  return { kind, trios, decidingTrio, ranking };
}

/**
 * Admin "select a different trio" on an Inconclusive Panel: returns the chosen trio's evaluation and
 * ranking. Guard 'trio-not-eligible' unless the trio is 3 distinct evaluated Reviewers.
 */
export function rankingForSelectedTrio(
  input: PanelEvaluationInput,
  evaluatedReviewerIds: readonly UserId[],
  trioReviewerIds: readonly UserId[],
): { readonly trio: TrioEvaluation; readonly ranking: readonly RankedApplication[] } {
  const distinct = new Set(trioReviewerIds).size === 3 && trioReviewerIds.length === 3;
  if (!distinct || trioReviewerIds.some((id) => !evaluatedReviewerIds.includes(id))) {
    throw new GuardViolationError(['trio-not-eligible']);
  }
  const trio = evaluateTrio(input, trioReviewerIds);
  return { trio, ranking: rankingFor(input, trio.reviewerIds) };
}
