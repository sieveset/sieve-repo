import type { UserId } from '../../../shared/domain';
import type { PanelDecision } from './panel-decision';

/** Raw counts for one Reviewer, derived at read time from the PanelDecisions they took part in. */
export interface ReviewerAgreementStats {
  /** Initial-stage decisions where the Reviewer was one of the first three. */
  readonly initialPanels: number;
  /** ...of which the panel expanded (outcome 'expanded'). */
  readonly initialPanelsExpanded: number;
  /** Expanded-stage decisions the Reviewer was evaluated in (initial or expansion reviewer). */
  readonly expandedPanels: number;
  /** ...where the Reviewer was NOT in the deciding (Winning) trio. */
  readonly expandedPanelsNotDeciding: number;
  /** ...where the Reviewer joined as an expansion reviewer (not one of the first three). */
  readonly expandedPanelsAsExpansionReviewer: number;
  /** Final decisions counted for the agreement rate (excludes 'admin-selected-trio', 'cancelled', 'expanded'). */
  readonly agreementEligible: number;
  /** ...where the Reviewer was in the deciding trio. */
  readonly agreementInDeciding: number;
  /** Expanded decisions resolved after an Inconclusive Panel ('admin-approved' | 'admin-selected-trio' | 'grace-expired'). */
  readonly inconclusiveInvolvement: number;
  /** Mean OCCC of expanded-stage trios including the Reviewer (finite values only); null if none. */
  readonly meanOcccWith: number | null;
  /** Mean OCCC of expanded-stage trios excluding the Reviewer (finite values only); null if none. */
  readonly meanOcccWithout: number | null;
}

function mean(values: readonly number[]): number | null {
  return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
}

/** Derives a Reviewer's agreement statistics. Decisions not involving the Reviewer are ignored. */
export function deriveReviewerAgreementStats(
  reviewerId: UserId,
  decisions: readonly PanelDecision[],
): ReviewerAgreementStats {
  let initialPanels = 0;
  let initialPanelsExpanded = 0;
  let expandedPanels = 0;
  let expandedPanelsNotDeciding = 0;
  let expandedPanelsAsExpansionReviewer = 0;
  let agreementEligible = 0;
  let agreementInDeciding = 0;
  let inconclusiveInvolvement = 0;
  const withR: number[] = [];
  const withoutR: number[] = [];
  for (const d of decisions) {
    if (!d.reviewerIds.includes(reviewerId)) {
      continue;
    }
    const inDeciding = d.decidingReviewerIds.includes(reviewerId);
    if (d.stage === 'initial') {
      initialPanels += 1;
      if (d.outcome === 'expanded') {
        initialPanelsExpanded += 1;
      }
    } else {
      expandedPanels += 1;
      if (!inDeciding) {
        expandedPanelsNotDeciding += 1;
      }
      if (!d.initialReviewerIds.includes(reviewerId)) {
        expandedPanelsAsExpansionReviewer += 1;
      }
      if (
        d.outcome === 'admin-approved' ||
        d.outcome === 'admin-selected-trio' ||
        d.outcome === 'grace-expired'
      ) {
        inconclusiveInvolvement += 1;
      }
      for (const trio of d.trios) {
        if (trio.occc !== null) {
          (trio.reviewerIds.includes(reviewerId) ? withR : withoutR).push(trio.occc);
        }
      }
    }
    if (
      d.outcome === 'concordant' ||
      d.outcome === 'admin-approved' ||
      d.outcome === 'grace-expired'
    ) {
      agreementEligible += 1;
      if (inDeciding) {
        agreementInDeciding += 1;
      }
    }
  }
  return {
    initialPanels,
    initialPanelsExpanded,
    expandedPanels,
    expandedPanelsNotDeciding,
    expandedPanelsAsExpansionReviewer,
    agreementEligible,
    agreementInDeciding,
    inconclusiveInvolvement,
    meanOcccWith: mean(withR),
    meanOcccWithout: mean(withoutR),
  };
}
