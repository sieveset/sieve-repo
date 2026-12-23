import {
  isBlank,
  scoringMethodsOf,
  throwIfIssues,
  type Instant,
  type JobId,
  type JobPolicy,
  type PanelDecisionId,
  type ReviewAssignmentId,
  type ScoringMethods,
  type UserId,
  type ValidationIssue,
} from '../../../shared/domain';
import { isConcordant, isSameTrio, type TrioEvaluation } from './panel-resolution';

export const PANEL_DECISION_OUTCOMES = [
  'concordant',
  'expanded',
  'admin-approved',
  'admin-selected-trio',
  'grace-expired',
  'cancelled',
] as const;
export type PanelDecisionOutcome = (typeof PANEL_DECISION_OUTCOMES)[number];

export type PanelStage = 'initial' | 'expanded';

const OUTCOMES_BY_STAGE: Readonly<Record<PanelStage, readonly PanelDecisionOutcome[]>> = {
  initial: ['concordant', 'expanded'],
  expanded: ['concordant', 'admin-approved', 'admin-selected-trio', 'grace-expired', 'cancelled'],
};

export interface PanelDecisionCi {
  readonly lower: number | null;
  readonly upper: number | null;
  readonly method: 'bca';
  readonly seed: number;
  readonly resamples: number;
}

/**
 * Immutable record of one concordance decision. At most one per (Job, stage). The single source for
 * reviewer agreement statistics (derived at read time; see reviewer-stats.ts).
 */
export interface PanelDecision {
  readonly id: PanelDecisionId;
  readonly jobId: JobId;
  readonly stage: PanelStage;
  readonly decidedAt: Instant;
  /** Everyone evaluated (3 initial, 5 expanded). Queried with array-contains. */
  readonly reviewerIds: readonly UserId[];
  readonly initialReviewerIds: readonly UserId[];
  readonly reviewerAssignmentIds: readonly ReviewAssignmentId[];
  readonly trios: readonly TrioEvaluation[];
  /** The trio whose ranking was used; [] for 'expanded' and 'cancelled'. */
  readonly decidingReviewerIds: readonly UserId[];
  /** True when the deciding trio's OCCC met the threshold. */
  readonly concordant: boolean;
  readonly outcome: PanelDecisionOutcome;
  /** Required for 'admin-selected-trio'; null otherwise. */
  readonly selectionReason: string | null;
  readonly methods: ScoringMethods;
  readonly ci: PanelDecisionCi | null;
}

export interface BuildPanelDecisionInput {
  readonly id: PanelDecisionId;
  readonly jobId: JobId;
  readonly stage: PanelStage;
  readonly decidedAt: Instant;
  readonly reviewerIds: readonly UserId[];
  readonly initialReviewerIds: readonly UserId[];
  readonly reviewerAssignmentIds: readonly ReviewAssignmentId[];
  readonly trios: readonly TrioEvaluation[];
  /**
   * The trio used, matched to `trios` by its Reviewers (order does not matter); the record keeps the
   * matching evaluation from `trios`. null for 'expanded' and 'cancelled'.
   */
  readonly decidingTrio: TrioEvaluation | null;
  readonly outcome: PanelDecisionOutcome;
  readonly selectionReason: string | null;
  readonly policy: JobPolicy;
  readonly ci: PanelDecisionCi | null;
}

/**
 * Builds and validates a PanelDecision. ValidationError issue codes:
 * outcome:not-allowed-for-stage; reviewerIds:wrong-count (3 initial / 5 expanded, distinct);
 * initialReviewerIds:invalid (3 distinct, subset of reviewerIds; equal to reviewerIds for 'initial');
 * reviewerAssignmentIds:wrong-count; trios:wrong-count (1 initial / 10 expanded);
 * decidingTrio:required | must-be-null | not-evaluated (no trio in `trios` has the same Reviewers);
 * selectionReason:required | must-be-null; ci:must-be-null (when there is no deciding trio).
 */
export function buildPanelDecision(input: BuildPanelDecisionInput): PanelDecision {
  const issues: ValidationIssue[] = [];
  const expectedReviewers = input.stage === 'initial' ? 3 : 5;
  if (!OUTCOMES_BY_STAGE[input.stage].includes(input.outcome)) {
    issues.push({ path: 'outcome', code: 'not-allowed-for-stage' });
  }
  if (
    input.reviewerIds.length !== expectedReviewers ||
    new Set(input.reviewerIds).size !== expectedReviewers
  ) {
    issues.push({ path: 'reviewerIds', code: 'wrong-count' });
  }
  const initial = input.initialReviewerIds;
  const initialValid =
    initial.length === 3 &&
    new Set(initial).size === 3 &&
    initial.every((id) => input.reviewerIds.includes(id)) &&
    (input.stage === 'expanded' || input.reviewerIds.every((id) => initial.includes(id)));
  if (!initialValid) {
    issues.push({ path: 'initialReviewerIds', code: 'invalid' });
  }
  if (input.reviewerAssignmentIds.length !== input.reviewerIds.length) {
    issues.push({ path: 'reviewerAssignmentIds', code: 'wrong-count' });
  }
  if (input.trios.length !== (input.stage === 'initial' ? 1 : 10)) {
    issues.push({ path: 'trios', code: 'wrong-count' });
  }
  const needsTrio = input.outcome !== 'expanded' && input.outcome !== 'cancelled';
  if (needsTrio && input.decidingTrio === null) {
    issues.push({ path: 'decidingTrio', code: 'required' });
  }
  if (!needsTrio && input.decidingTrio !== null) {
    issues.push({ path: 'decidingTrio', code: 'must-be-null' });
  }
  const requested = input.decidingTrio;
  const deciding =
    requested === null
      ? null
      : (input.trios.find((t) => isSameTrio(t.reviewerIds, requested.reviewerIds)) ?? null);
  if (requested !== null && deciding === null) {
    issues.push({ path: 'decidingTrio', code: 'not-evaluated' });
  }
  const isSelected = input.outcome === 'admin-selected-trio';
  if (isSelected && isBlank(input.selectionReason)) {
    issues.push({ path: 'selectionReason', code: 'required' });
  }
  if (!isSelected && input.selectionReason !== null) {
    issues.push({ path: 'selectionReason', code: 'must-be-null' });
  }
  if (input.decidingTrio === null && input.ci !== null) {
    issues.push({ path: 'ci', code: 'must-be-null' });
  }
  throwIfIssues(issues);
  return {
    id: input.id,
    jobId: input.jobId,
    stage: input.stage,
    decidedAt: input.decidedAt,
    reviewerIds: input.reviewerIds,
    initialReviewerIds: input.initialReviewerIds,
    reviewerAssignmentIds: input.reviewerAssignmentIds,
    trios: input.trios,
    decidingReviewerIds: deciding === null ? [] : deciding.reviewerIds,
    concordant: deciding !== null && isConcordant(deciding, input.policy.occcThreshold),
    outcome: input.outcome,
    selectionReason: input.selectionReason,
    methods: scoringMethodsOf(input.policy),
    ci: input.ci,
  };
}
