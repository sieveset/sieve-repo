import { describe, expect, it } from 'vitest';
import {
  R1,
  R2,
  R3,
  R4,
  R5,
  TEN_TRIOS,
  initialDecisionInput,
} from '../../../test-support/panel-builders';
import { userId } from '../../../test-support/fixtures';
import { deriveReviewerAgreementStats, type PanelDecision, buildPanelDecision } from './index';

function decision(overrides: Partial<PanelDecision>): PanelDecision {
  return {
    ...buildPanelDecision(initialDecisionInput()),
    ...overrides,
  };
}

describe('deriveReviewerAgreementStats', () => {
  it('derives every counter from the decisions the reviewer took part in', () => {
    const decisions: PanelDecision[] = [
      decision({ stage: 'initial', outcome: 'concordant' }),
      decision({ stage: 'initial', outcome: 'expanded', decidingReviewerIds: [] }),
      decision({
        stage: 'expanded',
        outcome: 'concordant',
        reviewerIds: [R1, R2, R3, R4, R5],
        decidingReviewerIds: [R1, R2, R4],
        trios: TEN_TRIOS.map((t) => ({ reviewerIds: t.reviewerIds, occc: t.occc, flags: t.flags })),
      }),
      decision({
        stage: 'expanded',
        outcome: 'grace-expired',
        reviewerIds: [R1, R2, R3, R4, R5],
        decidingReviewerIds: [R2, R4, R5],
        trios: [],
      }),
      decision({
        stage: 'expanded',
        outcome: 'admin-selected-trio',
        reviewerIds: [R1, R2, R3, R4, R5],
        decidingReviewerIds: [R1, R4, R5],
        trios: [],
      }),
      decision({ stage: 'initial', outcome: 'cancelled', decidingReviewerIds: [] }),
      decision({ reviewerIds: [R4, R5, userId('r6')] }),
    ];
    expect(deriveReviewerAgreementStats(R1, decisions)).toEqual({
      initialPanels: 3,
      initialPanelsExpanded: 1,
      expandedPanels: 3,
      expandedPanelsNotDeciding: 1,
      expandedPanelsAsExpansionReviewer: 0,
      agreementEligible: 3,
      agreementInDeciding: 2,
      inconclusiveInvolvement: 2,
      meanOcccWith: (0.2 + 0.91 + 0.5 + 0.1 + 0.1 + 0.6) / 6,
      meanOcccWithout: (0.1 + 0.1 + 0.6) / 3,
    });
    const r5 = deriveReviewerAgreementStats(R5, decisions);
    expect(r5.expandedPanelsAsExpansionReviewer).toBe(3);
    expect(r5.initialPanels).toBe(1);
  });

  it('a reviewer with no decisions gets zeros and null means', () => {
    expect(deriveReviewerAgreementStats(userId('nobody'), [decision({})])).toEqual({
      initialPanels: 0,
      initialPanelsExpanded: 0,
      expandedPanels: 0,
      expandedPanelsNotDeciding: 0,
      expandedPanelsAsExpansionReviewer: 0,
      agreementEligible: 0,
      agreementInDeciding: 0,
      inconclusiveInvolvement: 0,
      meanOcccWith: null,
      meanOcccWithout: null,
    });
  });
});
