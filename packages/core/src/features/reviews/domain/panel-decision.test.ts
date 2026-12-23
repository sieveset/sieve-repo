import { describe, expect, it } from 'vitest';
import { validationIssuesOf } from '../../../test-support/assertions';
import {
  R1,
  R2,
  R3,
  R4,
  R5,
  TEN_TRIOS,
  expandedDecisionInput,
  initialDecisionInput,
  trioEvaluation,
} from '../../../test-support/panel-builders';
import { T0, assignmentId, POLICY } from '../../../test-support/fixtures';
import { PANEL_DECISION_OUTCOMES, buildPanelDecision } from './index';

describe('buildPanelDecision', () => {
  it('builds the immutable record', () => {
    const d = buildPanelDecision(initialDecisionInput());
    expect(d).toEqual({
      id: 'pd-1',
      jobId: 'job-1',
      stage: 'initial',
      decidedAt: T0,
      reviewerIds: [R1, R2, R3],
      initialReviewerIds: [R1, R2, R3],
      reviewerAssignmentIds: ['a1', 'a2', 'a3'],
      trios: [{ reviewerIds: [R1, R2, R3], occc: 0.95, flags: [] }],
      decidingReviewerIds: [R1, R2, R3],
      concordant: true,
      outcome: 'concordant',
      selectionReason: null,
      methods: {
        aggregationMethodVersion: 'aggregation-v2',
        panelAggregation: 'total',
        tieHandling: 'break-by-spread',
        agreementMethod: 'candidate',
        occcThreshold: 0.7,
      },
      ci: { lower: 0.8, upper: 0.99, method: 'bca', seed: 1001, resamples: 2000 },
    });
    expect(PANEL_DECISION_OUTCOMES).toEqual([
      'concordant',
      'expanded',
      'admin-approved',
      'admin-selected-trio',
      'grace-expired',
      'cancelled',
    ]);
  });

  it('the deciding trio is matched to the evaluated trios by its Reviewers, not by object', () => {
    // As rankingForSelectedTrio returns it: a new object, here in another order and a different OCCC.
    const rebuilt = { ...trioEvaluation([R1, R4, R5], 0.99), reviewerIds: [R5, R4, R1] as const };
    const d = buildPanelDecision(
      expandedDecisionInput({
        outcome: 'admin-selected-trio',
        decidingTrio: rebuilt,
        selectionReason: 'r2 conflict',
      }),
    );
    // The record keeps the evaluated trio: sorted ids, OCCC 0.6 (below 0.7), so not concordant.
    expect(d.decidingReviewerIds).toEqual([R1, R4, R5]);
    expect(d.concordant).toBe(false);
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(
          expandedDecisionInput({ decidingTrio: trioEvaluation([R1, R2, R3], 0.95), trios: [] }),
        ),
      ),
    ).toContain('decidingTrio:not-evaluated');
  });

  it('expanded outcome has no deciding trio', () => {
    const low = trioEvaluation([R1, R2, R3], 0.4);
    const d = buildPanelDecision(
      initialDecisionInput({ trios: [low], decidingTrio: null, outcome: 'expanded', ci: null }),
    );
    expect(d).toMatchObject({
      decidingReviewerIds: [],
      concordant: false,
    });
  });

  it('expanded-stage decisions: grace-expired below threshold, admin-selected needs a reason', () => {
    const g = buildPanelDecision(
      expandedDecisionInput({
        outcome: 'grace-expired',
        decidingTrio: TEN_TRIOS[1] ?? null,
        policy: { ...POLICY, occcThreshold: 0.95 },
      }),
    );
    expect(g.concordant).toBe(false);
    expect(g.decidingReviewerIds).toEqual([R1, R2, R4]);
    const s = buildPanelDecision(
      expandedDecisionInput({
        outcome: 'admin-selected-trio',
        decidingTrio: TEN_TRIOS[5] ?? null,
        selectionReason: 'r2 conflict',
      }),
    );
    expect(s.selectionReason).toBe('r2 conflict');
    const noVar = buildPanelDecision(
      expandedDecisionInput({ outcome: 'admin-approved', decidingTrio: TEN_TRIOS[9] ?? null }),
    );
    expect(noVar.concordant).toBe(false);
  });

  it('reports every inconsistency', () => {
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(
          initialDecisionInput({
            outcome: 'grace-expired',
            reviewerIds: [R1, R2],
            initialReviewerIds: [R1, R2, R4],
            reviewerAssignmentIds: [assignmentId('a1')],
            trios: [],
            selectionReason: 'x',
          }),
        ),
      ),
    ).toEqual([
      'outcome:not-allowed-for-stage',
      'reviewerIds:wrong-count',
      'initialReviewerIds:invalid',
      'reviewerAssignmentIds:wrong-count',
      'trios:wrong-count',
      'decidingTrio:not-evaluated',
      'selectionReason:must-be-null',
    ]);
    expect(
      validationIssuesOf(() => buildPanelDecision(initialDecisionInput({ decidingTrio: null }))),
    ).toEqual(['decidingTrio:required', 'ci:must-be-null']);
    expect(
      validationIssuesOf(() => buildPanelDecision(initialDecisionInput({ outcome: 'cancelled' }))),
    ).toEqual(['outcome:not-allowed-for-stage', 'decidingTrio:must-be-null']);
    // An initial panel is either concordant or expanded — admin outcomes belong to the expanded stage.
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(initialDecisionInput({ outcome: 'admin-approved' })),
      ),
    ).toEqual(['outcome:not-allowed-for-stage']);
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(expandedDecisionInput({ outcome: 'admin-selected-trio' })),
      ),
    ).toEqual(['selectionReason:required']);
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(
          expandedDecisionInput({ outcome: 'admin-selected-trio', selectionReason: ' ' }),
        ),
      ),
    ).toEqual(['selectionReason:required']);
    expect(
      validationIssuesOf(() => buildPanelDecision(expandedDecisionInput({ outcome: 'expanded' }))),
    ).toEqual(['outcome:not-allowed-for-stage', 'decidingTrio:must-be-null']);
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(expandedDecisionInput({ initialReviewerIds: [R1, R1, R2] })),
      ),
    ).toEqual(['initialReviewerIds:invalid']);
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(initialDecisionInput({ reviewerIds: [R1, R2, R4] })),
      ),
    ).toEqual(['initialReviewerIds:invalid']);
    expect(
      validationIssuesOf(() =>
        buildPanelDecision(initialDecisionInput({ reviewerIds: [R1, R1, R2] })),
      ),
    ).toEqual(['reviewerIds:wrong-count', 'initialReviewerIds:invalid']);
  });
});
