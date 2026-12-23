import { throwIfIssues, type ValidationIssue } from './errors';
import type { RoleId } from './ids';

export const REVIEW_ACCEPTANCE_MODES = ['auto', 'manual'] as const;
export type ReviewAcceptanceMode = (typeof REVIEW_ACCEPTANCE_MODES)[number];

export const AGREEMENT_METHODS = ['candidate', 'item'] as const;
export type AgreementMethod = (typeof AGREEMENT_METHODS)[number];

/** aggregation-v2: Candidate Score = total of a Review's question scores (D30). */
export const AGGREGATION_METHOD_VERSIONS = ['aggregation-v2'] as const;
export type AggregationMethodVersion = (typeof AGGREGATION_METHOD_VERSIONS)[number];

/** How the deciding Reviewers' Candidate Scores combine into the Panel Score (D30). */
export const PANEL_AGGREGATIONS = ['total', 'mean', 'median'] as const;
export type PanelAggregation = (typeof PANEL_AGGREGATIONS)[number];

/** How equal Panel Scores are ordered (D31): by smaller spread first, or kept as shared ranks. */
export const TIE_HANDLINGS = ['break-by-spread', 'keep-ties'] as const;
export type TieHandling = (typeof TIE_HANDLINGS)[number];

export interface RolePassMark {
  readonly roleId: RoleId;
  readonly passMark: number;
}

/**
 * Every tunable of the platform. Stored as admin-editable data; each save gets a new `version`.
 * Durations are whole numbers in the unit named by the suffix.
 */
export interface PlatformSettings {
  readonly version: number;
  readonly applicationWindowDays: number;
  readonly extensionDays: number;
  readonly clientDecisionDays: number;
  readonly screeningSessionMinutes: number;
  readonly minimumProceedPool: number;
  readonly maxPanelPool: number;
  readonly questionCount: number;
  readonly defaultPassMark: number;
  readonly passMarks: readonly RolePassMark[];
  readonly acceptanceWindowHours: number;
  readonly reviewDeadlineHours: number;
  readonly reviewAcceptance: ReviewAcceptanceMode;
  readonly acceptanceReviewHours: number;
  /** Shortest accepted Justification on a Review Response, in characters after trimming. */
  readonly minJustificationChars: number;
  readonly aggregationMethodVersion: AggregationMethodVersion;
  readonly panelAggregation: PanelAggregation;
  readonly tieHandling: TieHandling;
  readonly agreementMethod: AgreementMethod;
  readonly occcThreshold: number;
  readonly inconclusiveGraceHours: number;
  readonly paymentWindowDays: number;
  readonly maxActiveEvaluations: number;
  readonly seatHoldMinutes: number;
}

/**
 * The settings a Job freezes when it is approved. Every per-Job rule reads the Job's policy,
 * never the live PlatformSettings. `passMark` is already resolved for the Job's role.
 */
export interface JobPolicy {
  readonly settingsVersion: number;
  readonly applicationWindowDays: number;
  readonly extensionDays: number;
  readonly clientDecisionDays: number;
  readonly screeningSessionMinutes: number;
  readonly minimumProceedPool: number;
  readonly maxPanelPool: number;
  readonly questionCount: number;
  readonly passMark: number;
  readonly acceptanceWindowHours: number;
  readonly reviewDeadlineHours: number;
  readonly reviewAcceptance: ReviewAcceptanceMode;
  readonly acceptanceReviewHours: number;
  /** Shortest accepted Justification on a Review Response, in characters after trimming. */
  readonly minJustificationChars: number;
  readonly aggregationMethodVersion: AggregationMethodVersion;
  readonly panelAggregation: PanelAggregation;
  readonly tieHandling: TieHandling;
  readonly agreementMethod: AgreementMethod;
  readonly occcThreshold: number;
  readonly inconclusiveGraceHours: number;
  readonly paymentWindowDays: number;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  version: 2,
  applicationWindowDays: 7,
  extensionDays: 7,
  clientDecisionDays: 7,
  screeningSessionMinutes: 30,
  minimumProceedPool: 4,
  maxPanelPool: 12,
  questionCount: 10,
  defaultPassMark: 5,
  passMarks: [],
  acceptanceWindowHours: 24,
  reviewDeadlineHours: 72,
  reviewAcceptance: 'auto',
  acceptanceReviewHours: 24,
  minJustificationChars: 40,
  aggregationMethodVersion: 'aggregation-v2',
  panelAggregation: 'total',
  tieHandling: 'break-by-spread',
  agreementMethod: 'candidate',
  occcThreshold: 0.7,
  inconclusiveGraceHours: 24,
  paymentWindowDays: 30,
  maxActiveEvaluations: 2,
  seatHoldMinutes: 60,
};

function checkInteger(
  issues: ValidationIssue[],
  path: string,
  value: number,
  min: number,
  max: number,
): void {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    issues.push({ path, code: 'out-of-range' });
  }
}

/**
 * Throws ValidationError listing EVERY out-of-range field (issue code 'out-of-range',
 * 'unsupported-value' or 'duplicate-role'). Ranges are documented in domain-core-spec.md §5.
 */
export function validatePlatformSettings(s: PlatformSettings): void {
  const issues: ValidationIssue[] = [];
  checkInteger(issues, 'version', s.version, 1, Number.MAX_SAFE_INTEGER);
  checkInteger(issues, 'applicationWindowDays', s.applicationWindowDays, 1, 60);
  checkInteger(issues, 'extensionDays', s.extensionDays, 1, 30);
  checkInteger(issues, 'clientDecisionDays', s.clientDecisionDays, 1, 30);
  checkInteger(issues, 'screeningSessionMinutes', s.screeningSessionMinutes, 5, 180);
  checkInteger(issues, 'maxPanelPool', s.maxPanelPool, 7, 30);
  checkInteger(issues, 'minimumProceedPool', s.minimumProceedPool, 3, s.maxPanelPool);
  checkInteger(issues, 'questionCount', s.questionCount, 1, 50);
  checkInteger(issues, 'defaultPassMark', s.defaultPassMark, 0, s.questionCount);
  const seenRoles = new Set<string>();
  s.passMarks.forEach((entry, index) => {
    checkInteger(issues, `passMarks.${String(index)}.passMark`, entry.passMark, 0, s.questionCount);
    if (seenRoles.has(entry.roleId)) {
      issues.push({ path: `passMarks.${String(index)}.roleId`, code: 'duplicate-role' });
    }
    seenRoles.add(entry.roleId);
  });
  checkInteger(issues, 'acceptanceWindowHours', s.acceptanceWindowHours, 1, 168);
  checkInteger(issues, 'reviewDeadlineHours', s.reviewDeadlineHours, 1, 720);
  if (!(REVIEW_ACCEPTANCE_MODES as readonly string[]).includes(s.reviewAcceptance)) {
    issues.push({ path: 'reviewAcceptance', code: 'unsupported-value' });
  }
  checkInteger(issues, 'acceptanceReviewHours', s.acceptanceReviewHours, 1, 168);
  checkInteger(issues, 'minJustificationChars', s.minJustificationChars, 1, 500);
  if (!(AGGREGATION_METHOD_VERSIONS as readonly string[]).includes(s.aggregationMethodVersion)) {
    issues.push({ path: 'aggregationMethodVersion', code: 'unsupported-value' });
  }
  if (!(PANEL_AGGREGATIONS as readonly string[]).includes(s.panelAggregation)) {
    issues.push({ path: 'panelAggregation', code: 'unsupported-value' });
  }
  if (!(TIE_HANDLINGS as readonly string[]).includes(s.tieHandling)) {
    issues.push({ path: 'tieHandling', code: 'unsupported-value' });
  }
  if (!(AGREEMENT_METHODS as readonly string[]).includes(s.agreementMethod)) {
    issues.push({ path: 'agreementMethod', code: 'unsupported-value' });
  }
  if (!Number.isFinite(s.occcThreshold) || s.occcThreshold <= 0 || s.occcThreshold > 1) {
    issues.push({ path: 'occcThreshold', code: 'out-of-range' });
  }
  checkInteger(issues, 'inconclusiveGraceHours', s.inconclusiveGraceHours, 1, 168);
  checkInteger(issues, 'paymentWindowDays', s.paymentWindowDays, 1, 90);
  checkInteger(issues, 'maxActiveEvaluations', s.maxActiveEvaluations, 1, 10);
  checkInteger(issues, 'seatHoldMinutes', s.seatHoldMinutes, 5, 1440);
  throwIfIssues(issues);
}

/** The pass mark for a role: its explicit entry in `passMarks`, else `defaultPassMark`. */
export function passMarkForRole(settings: PlatformSettings, roleId: RoleId): number {
  const entry = settings.passMarks.find((p) => p.roleId === roleId);
  return entry === undefined ? settings.defaultPassMark : entry.passMark;
}

/** Validates `settings`, then copies the per-Job fields into a JobPolicy for `roleId`. */
export function snapshotJobPolicy(settings: PlatformSettings, roleId: RoleId): JobPolicy {
  validatePlatformSettings(settings);
  return {
    settingsVersion: settings.version,
    applicationWindowDays: settings.applicationWindowDays,
    extensionDays: settings.extensionDays,
    clientDecisionDays: settings.clientDecisionDays,
    screeningSessionMinutes: settings.screeningSessionMinutes,
    minimumProceedPool: settings.minimumProceedPool,
    maxPanelPool: settings.maxPanelPool,
    questionCount: settings.questionCount,
    passMark: passMarkForRole(settings, roleId),
    acceptanceWindowHours: settings.acceptanceWindowHours,
    reviewDeadlineHours: settings.reviewDeadlineHours,
    reviewAcceptance: settings.reviewAcceptance,
    acceptanceReviewHours: settings.acceptanceReviewHours,
    minJustificationChars: settings.minJustificationChars,
    aggregationMethodVersion: settings.aggregationMethodVersion,
    panelAggregation: settings.panelAggregation,
    tieHandling: settings.tieHandling,
    agreementMethod: settings.agreementMethod,
    occcThreshold: settings.occcThreshold,
    inconclusiveGraceHours: settings.inconclusiveGraceHours,
    paymentWindowDays: settings.paymentWindowDays,
  };
}

/** The scoring and agreement methods a Job Policy fixes; recorded on every Panel Decision. */
export type ScoringMethods = Pick<
  JobPolicy,
  | 'aggregationMethodVersion'
  | 'panelAggregation'
  | 'tieHandling'
  | 'agreementMethod'
  | 'occcThreshold'
>;

export function scoringMethodsOf(policy: JobPolicy): ScoringMethods {
  return {
    aggregationMethodVersion: policy.aggregationMethodVersion,
    panelAggregation: policy.panelAggregation,
    tieHandling: policy.tieHandling,
    agreementMethod: policy.agreementMethod,
    occcThreshold: policy.occcThreshold,
  };
}
