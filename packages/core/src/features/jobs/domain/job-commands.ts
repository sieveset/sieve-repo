import {
  SUPPORTED_CURRENCIES,
  GuardViolationError,
  InvariantViolationError,
  addDays,
  addHours,
  assertCommandActor,
  assertOwner,
  assertTransition,
  compareMoney,
  isAfter,
  isAtOrAfter,
  isBlank,
  isPositiveMoney,
  requireUserId,
  snapshotJobPolicy,
  throwIfIssues,
  throwIfViolations,
  type Actor,
  type Instant,
  type JobId,
  type PlatformSettings,
  type RoleId,
  type ValidationIssue,
} from '../../../shared/domain';
import {
  OPENINGS,
  requirePolicy,
  requirePricing,
  type CancellationReason,
  type ClassificationMethod,
  type Disclosure,
  type Job,
  type JobBudget,
  type JobCanceller,
  type JobEscalation,
  type ShortlistSummary,
  type Openings,
  type SuggestedQuestion,
} from './job';
import { JOB_MACHINE, type JobEvent, type JobStatus } from './job-machine';
import {
  freezePricing,
  isFeeWaived,
  isTierAtLeast,
  PANEL_TIERS,
  type PanelTier,
  type PricingSchedule,
} from './pricing';
import {
  decidePoolSettlement,
  paymentWindowClosesAt,
  refundDueOnCancel,
  shortlistDisclosures,
} from './job-rules';
import { isPoolFull } from './seats';

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

function assertJobOwner(job: Job, event: JobEvent, actor: Actor): void {
  assertOwner(actor.userId === job.clientId, JOB_MACHINE, event, actor);
}

/** `current` followed by each of `added` not already present, in order. */
function addDisclosures(
  current: readonly Disclosure[],
  added: readonly Disclosure[],
): readonly Disclosure[] {
  return added.reduce<readonly Disclosure[]>(
    (acc, d) => (acc.includes(d) ? acc : [...acc, d]),
    current,
  );
}

// ---------------------------------------------------------------------------------------------
// Draft creation and editing (not state transitions)
// ---------------------------------------------------------------------------------------------

/**
 * Creates an empty draft owned by the acting Client.
 * ActorNotAllowedError (command 'create', reason 'actor-kind') unless the actor is a client.
 */
export function createDraftJob(input: { readonly id: JobId }, actor: Actor, now: Instant): Job {
  assertCommandActor(JOB_MACHINE, 'create', actor, ['client']);
  return {
    id: input.id,
    clientId: requireUserId(actor),
    status: 'draft',
    title: '',
    description: '',
    roleId: null,
    skills: [],
    budget: null,
    openings: 1,
    startBy: null,
    requiredQualifications: [],
    suggestedQuestions: [],
    requestedTier: null,
    classification: null,
    pricing: null,
    policy: null,
    intake: { passedCount: 0, runningCount: 0, heldCount: 0 },
    extensionUsed: false,
    expanded: false,
    disclosures: [],
    escalation: null,
    cancellation: null,
    returnNote: null,
    rejectionReason: null,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
    approvedAt: null,
    publishedAt: null,
    applicationsCloseAt: null,
    intakeClosedAt: null,
    clientDecisionDueAt: null,
    panelStartedAt: null,
    expandedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    rejectedAt: null,
  };
}

/** Wizard fields a Client may change while the Job is a draft. Omitted fields are left unchanged. */
export interface DraftJobPatch {
  readonly title?: string;
  readonly description?: string;
  readonly roleId?: RoleId | null;
  readonly skills?: readonly string[];
  readonly budget?: JobBudget | null;
  readonly openings?: number;
  readonly startBy?: Instant | null;
  readonly requiredQualifications?: readonly string[];
  readonly suggestedQuestions?: readonly SuggestedQuestion[];
  readonly requestedTier?: PanelTier | null;
}

export const DRAFT_LIMITS = {
  titleMaxLength: 200,
  descriptionMaxLength: 20_000,
  maxSkills: 30,
  maxRequiredQualifications: 10,
  maxSuggestedQuestions: 10,
} as const;

function checkStringList(
  issues: ValidationIssue[],
  path: string,
  values: readonly string[],
  max: number,
): void {
  if (values.length > max) {
    issues.push({ path, code: 'too-many' });
  }
  if (values.some(isBlank)) {
    issues.push({ path, code: 'blank-item' });
  }
  if (new Set(values).size !== values.length) {
    issues.push({ path, code: 'duplicate-item' });
  }
}

/**
 * Throws ValidationError listing every invalid field in the patch:
 * title | description:too-long; skills | requiredQualifications | suggestedQuestions:too-many |
 * blank-item | duplicate-item; openings:out-of-range; budget:not-positive | currency-mismatch |
 * min-above-max | fixed-must-have-min-equal-max; requestedTier:unsupported-value.
 */
export function validateDraftJobPatch(patch: DraftJobPatch): void {
  const issues: ValidationIssue[] = [];
  if (patch.title !== undefined && patch.title.length > DRAFT_LIMITS.titleMaxLength) {
    issues.push({ path: 'title', code: 'too-long' });
  }
  if (
    patch.description !== undefined &&
    patch.description.length > DRAFT_LIMITS.descriptionMaxLength
  ) {
    issues.push({ path: 'description', code: 'too-long' });
  }
  if (patch.skills !== undefined) {
    checkStringList(issues, 'skills', patch.skills, DRAFT_LIMITS.maxSkills);
  }
  if (patch.requiredQualifications !== undefined) {
    checkStringList(
      issues,
      'requiredQualifications',
      patch.requiredQualifications,
      DRAFT_LIMITS.maxRequiredQualifications,
    );
  }
  if (patch.suggestedQuestions !== undefined) {
    const questions = patch.suggestedQuestions;
    if (questions.length > DRAFT_LIMITS.maxSuggestedQuestions) {
      issues.push({ path: 'suggestedQuestions', code: 'too-many' });
    }
    if (questions.some((q) => q.id.length === 0 || isBlank(q.text))) {
      issues.push({ path: 'suggestedQuestions', code: 'blank-item' });
    }
    if (new Set(questions.map((q) => q.id)).size !== questions.length) {
      issues.push({ path: 'suggestedQuestions', code: 'duplicate-item' });
    }
  }
  if (patch.openings !== undefined && !(OPENINGS as readonly number[]).includes(patch.openings)) {
    issues.push({ path: 'openings', code: 'out-of-range' });
  }
  if (patch.budget !== undefined && patch.budget !== null) {
    const budget = patch.budget;
    if (!isPositiveMoney(budget.min) || !isPositiveMoney(budget.max)) {
      issues.push({ path: 'budget', code: 'not-positive' });
    }
    if (
      budget.min.currency !== budget.max.currency ||
      !SUPPORTED_CURRENCIES.includes(budget.min.currency)
    ) {
      issues.push({ path: 'budget', code: 'currency-mismatch' });
    } else if (compareMoney(budget.min, budget.max) > 0) {
      issues.push({ path: 'budget', code: 'min-above-max' });
    } else if (budget.kind === 'fixed' && compareMoney(budget.min, budget.max) !== 0) {
      issues.push({ path: 'budget', code: 'fixed-must-have-min-equal-max' });
    }
  }
  if (
    patch.requestedTier !== undefined &&
    patch.requestedTier !== null &&
    !(PANEL_TIERS as readonly string[]).includes(patch.requestedTier)
  ) {
    issues.push({ path: 'requestedTier', code: 'unsupported-value' });
  }
  throwIfIssues(issues);
}

/**
 * Applies a patch to a draft. Not a state transition.
 * Throws GuardViolationError(['job-not-editable']) unless status is 'draft';
 * ActorNotAllowedError (command 'edit-draft') unless the actor is the owning client; ValidationError
 * for bad fields.
 */
export function updateDraftJob(job: Job, patch: DraftJobPatch, actor: Actor, now: Instant): Job {
  assertCommandActor(JOB_MACHINE, 'edit-draft', actor, ['client'], job.clientId);
  if (job.status !== 'draft') {
    throw new GuardViolationError(['job-not-editable']);
  }
  validateDraftJobPatch(patch);
  return {
    ...job,
    title: patch.title ?? job.title,
    description: patch.description ?? job.description,
    roleId: patch.roleId === undefined ? job.roleId : patch.roleId,
    skills: patch.skills ?? job.skills,
    budget: patch.budget === undefined ? job.budget : patch.budget,
    openings: patch.openings === undefined ? job.openings : (patch.openings as Openings),
    startBy: patch.startBy === undefined ? job.startBy : patch.startBy,
    requiredQualifications: patch.requiredQualifications ?? job.requiredQualifications,
    suggestedQuestions: patch.suggestedQuestions ?? job.suggestedQuestions,
    requestedTier: patch.requestedTier === undefined ? job.requestedTier : patch.requestedTier,
    updatedAt: now,
  };
}

/**
 * Deleting a draft is a service operation. ActorNotAllowedError (command 'delete-draft') unless the
 * actor is the owning client; GuardViolationError 'job-not-deletable' unless the Job is a draft.
 */
export function assertDraftDeletable(job: Job, actor: Actor): void {
  assertCommandActor(JOB_MACHINE, 'delete-draft', actor, ['client'], job.clientId);
  if (job.status !== 'draft') {
    throw new GuardViolationError(['job-not-deletable']);
  }
}

// ---------------------------------------------------------------------------------------------
// Classification gate
// ---------------------------------------------------------------------------------------------

/**
 * draft → submitted (client owner). Guard codes (all reported together): 'title-required',
 * 'description-required', 'role-required', 'skills-required', 'budget-required', 'tier-required'.
 */
export function submitJob(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'submit', actor);
  assertJobOwner(job, 'submit', actor);
  const violations: string[] = [];
  if (isBlank(job.title)) violations.push('title-required');
  if (isBlank(job.description)) violations.push('description-required');
  if (job.roleId === null) violations.push('role-required');
  if (job.skills.length === 0) violations.push('skills-required');
  if (job.budget === null) violations.push('budget-required');
  if (job.requestedTier === null) violations.push('tier-required');
  throwIfViolations(violations);
  return { ...job, status: to, submittedAt: now, returnNote: null, updatedAt: now };
}

/** submitted → draft (client owner takes the Job back to edit it). */
export function retractSubmission(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'retract-submission', actor);
  assertJobOwner(job, 'retract-submission', actor);
  return { ...job, status: to, updatedAt: now };
}

/** submitted → draft (admin/system) with a required note: ValidationError note:required. */
export function returnJobToDraft(
  job: Job,
  input: { readonly note: string },
  actor: Actor,
  now: Instant,
): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'return-to-draft', actor);
  throwIfIssues(isBlank(input.note) ? [{ path: 'note', code: 'required' }] : []);
  return { ...job, status: to, returnNote: input.note, updatedAt: now };
}

export interface ApproveJobInput {
  readonly finalRoleId: RoleId;
  readonly minimumTier: PanelTier;
  readonly method: ClassificationMethod;
  /** 0..1 for automated methods; null for manual. */
  readonly confidence: number | null;
  readonly reason: string | null;
  /** Ids of the Client's suggested questions Sieve approved for use in Screening. */
  readonly approvedQuestionIds: readonly string[];
  /** Roles that currently have an active rubric (RoleDefinition). */
  readonly activeRubricRoleIds: readonly RoleId[];
  readonly pricingSchedule: PricingSchedule;
  readonly settings: PlatformSettings;
}

/**
 * submitted → awaiting-payment (admin or system). Records the JobClassification, freezes pricing
 * for the Client's requestedTier, snapshots the JobPolicy for the final role, sets roleId to the
 * final role and approvedAt.
 * ValidationError: confidence:out-of-range (must be null or within 0..1).
 * GuardViolationError codes (all reported together): 'tier-below-minimum',
 * 'role-has-no-active-rubric', 'unknown-suggested-question'.
 */
export function approveJob(job: Job, input: ApproveJobInput, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'approve', actor);
  if (job.roleId === null || job.requestedTier === null) {
    throw new InvariantViolationError('submitted-job-incomplete');
  }
  if (input.confidence !== null && !(input.confidence >= 0 && input.confidence <= 1)) {
    throwIfIssues([{ path: 'confidence', code: 'out-of-range' }]);
  }
  const violations: string[] = [];
  if (!isTierAtLeast(job.requestedTier, input.minimumTier)) {
    violations.push('tier-below-minimum');
  }
  if (!input.activeRubricRoleIds.includes(input.finalRoleId)) {
    violations.push('role-has-no-active-rubric');
  }
  const suggestedIds = job.suggestedQuestions.map((q) => q.id);
  if (input.approvedQuestionIds.some((id) => !suggestedIds.includes(id))) {
    violations.push('unknown-suggested-question');
  }
  throwIfViolations(violations);
  return {
    ...job,
    status: to,
    roleId: input.finalRoleId,
    classification: {
      proposedRoleId: job.roleId,
      proposedTier: job.requestedTier,
      finalRoleId: input.finalRoleId,
      minimumTier: input.minimumTier,
      decidedBy: actor.kind === 'admin' ? 'admin' : 'system',
      deciderUserId: actor.userId,
      method: input.method,
      confidence: input.confidence,
      reason: input.reason,
      approvedQuestionIds: input.approvedQuestionIds,
      decidedAt: now,
    },
    pricing: freezePricing(job.requestedTier, input.pricingSchedule),
    policy: snapshotJobPolicy(input.settings, input.finalRoleId),
    approvedAt: now,
    updatedAt: now,
  };
}

/** submitted → rejected (admin/system). ValidationError reason:required. */
export function rejectJob(
  job: Job,
  input: { readonly reason: string },
  actor: Actor,
  now: Instant,
): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'reject', actor);
  throwIfIssues(isBlank(input.reason) ? [{ path: 'reason', code: 'required' }] : []);
  return { ...job, status: to, rejectionReason: input.reason, rejectedAt: now, updatedAt: now };
}

/** awaiting-payment → draft (client owner). Clears classification, pricing, policy and approvedAt. */
export function revertJobToDraft(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'revert-to-draft', actor);
  assertJobOwner(job, 'revert-to-draft', actor);
  return {
    ...job,
    status: to,
    classification: null,
    pricing: null,
    policy: null,
    approvedAt: null,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------------------------
// Payment and application window
// ---------------------------------------------------------------------------------------------

export const FEE_SETTLEMENTS = ['paid', 'waived'] as const;
export type FeeSettlement = (typeof FEE_SETTLEMENTS)[number];

export interface PublishJobInput {
  /** 'paid': the fee charge succeeded or the Wallet posting was made. 'waived': a Fee Waiver applies. */
  readonly settlement: FeeSettlement;
}

/**
 * awaiting-payment → accepting-applications (system). Opens the Application Window.
 * A waived Job is published in the same step as its approval; a paid one after the fee is paid.
 * GuardViolationError: 'fee-not-waived' (settlement 'waived' but no Fee Waiver frozen on the Job);
 * 'fee-waived' (settlement 'paid' but the Job's fee is waived).
 */
export function publishJob(job: Job, input: PublishJobInput, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'publish', actor);
  const policy = requirePolicy(job);
  const waived = isFeeWaived(requirePricing(job));
  if (input.settlement === 'waived' && !waived) {
    throw new GuardViolationError(['fee-not-waived']);
  }
  if (input.settlement === 'paid' && waived) {
    throw new GuardViolationError(['fee-waived']);
  }
  return {
    ...job,
    status: to,
    publishedAt: now,
    applicationsCloseAt: addDays(now, policy.applicationWindowDays),
    updatedAt: now,
  };
}

/**
 * awaiting-payment → cancelled (system) once now >= approvedAt + paymentWindowDays.
 * GuardViolationError 'payment-window-open' before that; 'fee-waived' if the Job owes nothing.
 * No refund (nothing was charged).
 */
export function expireUnpaidJob(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'expire-unpaid', actor);
  const closesAt = paymentWindowClosesAt(job);
  if (closesAt === null || !isAtOrAfter(now, closesAt)) {
    throw new GuardViolationError(['payment-window-open']);
  }
  if (isFeeWaived(requirePricing(job))) {
    throw new GuardViolationError(['fee-waived']);
  }
  return {
    ...job,
    status: to,
    cancellation: {
      by: 'system',
      byUserId: null,
      reason: 'payment-window-expired',
      note: null,
      refundDue: false,
      at: now,
    },
    cancelledAt: now,
    updatedAt: now,
  };
}

/** accepting-applications → pool-settling (system) once now >= applicationsCloseAt. Guard: 'intake-window-open'. */
export function closeIntake(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'close-intake', actor);
  if (job.applicationsCloseAt === null || !isAtOrAfter(now, job.applicationsCloseAt)) {
    throw new GuardViolationError(['intake-window-open']);
  }
  return { ...job, status: to, intakeClosedAt: now, updatedAt: now };
}

/**
 * → in-review (system): Panel Start.
 * From accepting-applications: only when the pool is full (guard 'pool-not-full'); sets intakeClosedAt.
 * From pool-settling: only when decidePoolSettlement(job, now) === 'start-panel' (guard 'pool-not-ready').
 */
export function startPanel(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'start-panel', actor);
  if (job.status === 'accepting-applications') {
    if (!isPoolFull(job)) {
      throw new GuardViolationError(['pool-not-full']);
    }
    return { ...job, status: to, intakeClosedAt: now, panelStartedAt: now, updatedAt: now };
  }
  if (decidePoolSettlement(job, now) !== 'start-panel') {
    throw new GuardViolationError(['pool-not-ready']);
  }
  return { ...job, status: to, panelStartedAt: now, updatedAt: now };
}

/**
 * pool-settling → accepting-applications (system) when decidePoolSettlement === 'extend'
 * (guard 'extension-not-applicable'). Sets extensionUsed, reopens intake for extensionDays from now.
 */
export function extendApplicationWindow(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'extend', actor);
  if (decidePoolSettlement(job, now) !== 'extend') {
    throw new GuardViolationError(['extension-not-applicable']);
  }
  const policy = requirePolicy(job);
  return {
    ...job,
    status: to,
    extensionUsed: true,
    applicationsCloseAt: addDays(now, policy.extensionDays),
    intakeClosedAt: null,
    updatedAt: now,
  };
}

/**
 * pool-settling → awaiting-client-decision (system) when decidePoolSettlement === 'request-decision'
 * (guard 'decision-not-applicable'). Sets clientDecisionDueAt = now + clientDecisionDays.
 */
export function requestClientDecision(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'request-decision', actor);
  if (decidePoolSettlement(job, now) !== 'request-decision') {
    throw new GuardViolationError(['decision-not-applicable']);
  }
  const policy = requirePolicy(job);
  return {
    ...job,
    status: to,
    clientDecisionDueAt: addDays(now, policy.clientDecisionDays),
    updatedAt: now,
  };
}

/**
 * awaiting-client-decision → in-review (client owner): proceed with the smaller pool.
 * Guard 'decision-window-closed' when now > clientDecisionDueAt. Adds the 'small-pool' disclosure.
 */
export function proceedWithSmallPool(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'proceed', actor);
  assertJobOwner(job, 'proceed', actor);
  if (job.clientDecisionDueAt === null || isAfter(now, job.clientDecisionDueAt)) {
    throw new GuardViolationError(['decision-window-closed']);
  }
  return {
    ...job,
    status: to,
    panelStartedAt: now,
    disclosures: addDisclosures(job.disclosures, ['small-pool']),
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------------------------
// Cancellation
// ---------------------------------------------------------------------------------------------

const REASONS_BY_ACTOR: Readonly<Record<JobCanceller, readonly CancellationReason[]>> = {
  client: ['client-request'],
  system: ['pool-too-small', 'client-decision-timeout', 'no-available-candidates'],
  admin: ['inconclusive-panel', 'cannot-deliver', 'policy-violation', 'other'],
};

export interface CancelJobInput {
  readonly reason: CancellationReason;
  readonly note: string | null;
  /** Admin only: whether the fee is refunded. Must be null for client and system. */
  readonly adminRefund: boolean | null;
}

/**
 * Any cancellable state → cancelled (client owner, admin, or system).
 * ValidationError: reason:not-allowed-for-actor; note:required (admin 'policy-violation' / 'other');
 * adminRefund:required (admin, fee not waived) / adminRefund:fee-waived (admin passes true on a
 * Job under a Fee Waiver; null or false are fine) / adminRefund:must-be-null (client, system).
 * System guards (GuardViolationError):
 *   'pool-too-small'          requires status pool-settling and decidePoolSettlement === 'cancel-refund'
 *   'client-decision-timeout' requires status awaiting-client-decision and now > clientDecisionDueAt
 *   'no-available-candidates' requires status in-review, expanded-review or escalated (every ranked
 *                             Application withdrew before Delivery)
 *   (violation code: 'cancel-reason-not-applicable')
 * Admin 'inconclusive-panel' requires status escalated (same violation code).
 * refundDue comes from refundDueOnCancel (always false under a Fee Waiver). When cancelling from `escalated`, the escalation is
 * marked resolved with resolution 'cancel'.
 */
export function cancelJob(job: Job, input: CancelJobInput, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'cancel', actor);
  if (actor.kind === 'client') {
    assertJobOwner(job, 'cancel', actor);
  }
  // The transition table lets only client, admin and system fire 'cancel'.
  const by = actor.kind as JobCanceller;
  const issues: ValidationIssue[] = [];
  if (!REASONS_BY_ACTOR[by].includes(input.reason)) {
    issues.push({ path: 'reason', code: 'not-allowed-for-actor' });
  }
  if (
    by === 'admin' &&
    (input.reason === 'policy-violation' || input.reason === 'other') &&
    isBlank(input.note)
  ) {
    issues.push({ path: 'note', code: 'required' });
  }
  const waived = isFeeWaived(requirePricing(job));
  if (by === 'admin' && !waived && input.adminRefund === null) {
    issues.push({ path: 'adminRefund', code: 'required' });
  }
  if (by === 'admin' && waived && input.adminRefund === true) {
    issues.push({ path: 'adminRefund', code: 'fee-waived' });
  }
  if (by !== 'admin' && input.adminRefund !== null) {
    issues.push({ path: 'adminRefund', code: 'must-be-null' });
  }
  throwIfIssues(issues);

  const applicable = ((): boolean => {
    switch (input.reason) {
      case 'pool-too-small':
        return job.status === 'pool-settling' && decidePoolSettlement(job, now) === 'cancel-refund';
      case 'client-decision-timeout':
        return (
          job.status === 'awaiting-client-decision' &&
          job.clientDecisionDueAt !== null &&
          isAfter(now, job.clientDecisionDueAt)
        );
      case 'no-available-candidates':
        return (
          job.status === 'in-review' ||
          job.status === 'expanded-review' ||
          job.status === 'escalated'
        );
      case 'inconclusive-panel':
        return job.status === 'escalated';
      case 'client-request':
      case 'cannot-deliver':
      case 'policy-violation':
      case 'other':
      case 'payment-window-expired':
        return true;
    }
  })();
  throwIfViolations(applicable ? [] : ['cancel-reason-not-applicable']);

  const refundDue = refundDueOnCancel(job, by, input.adminRefund);
  const escalation: JobEscalation | null =
    job.escalation !== null && job.status === 'escalated'
      ? { ...job.escalation, resolvedAt: now, resolution: 'cancel' }
      : job.escalation;
  return {
    ...job,
    status: to,
    escalation,
    cancellation: {
      by,
      byUserId: actor.userId,
      reason: input.reason,
      note: input.note,
      refundDue,
      at: now,
    },
    cancelledAt: now,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------------------------
// Review outcome
// ---------------------------------------------------------------------------------------------

/** Input of every command that ends the review stage with Delivery. */
export interface DeliveryInput {
  readonly shortlist: ShortlistSummary;
}

/**
 * Shared delivery step (D32): validates the summary (ValidationError shortlist.target:out-of-range when
 * not an integer >= 1; shortlist.shortlistedCount:out-of-range when not an integer >= 0), refuses an empty
 * Shortlist (GuardViolationError 'shortlist-empty' — the system cancels with 'no-available-candidates'
 * instead), and adds the Shortlist's disclosures after `extra`.
 */
function deliver(
  job: Job,
  to: JobStatus,
  input: DeliveryInput,
  extra: readonly Disclosure[],
  now: Instant,
): Job {
  const { shortlistedCount, target } = input.shortlist;
  const issues: ValidationIssue[] = [];
  if (!Number.isSafeInteger(target) || target < 1) {
    issues.push({ path: 'shortlist.target', code: 'out-of-range' });
  }
  if (!Number.isSafeInteger(shortlistedCount) || shortlistedCount < 0) {
    issues.push({ path: 'shortlist.shortlistedCount', code: 'out-of-range' });
  }
  throwIfIssues(issues);
  if (shortlistedCount === 0) {
    throw new GuardViolationError(['shortlist-empty']);
  }
  const disclosures = addDisclosures(job.disclosures, [
    ...extra,
    ...shortlistDisclosures(input.shortlist),
  ]);
  return { ...job, status: to, disclosures, deliveredAt: now, updatedAt: now };
}

/** in-review | expanded-review → delivered (system): the deciding trio was concordant. */
export function resolveConcordant(job: Job, input: DeliveryInput, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'resolve', actor);
  return deliver(job, to, input, [], now);
}

export function expandPanel(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'expand', actor);
  return { ...job, status: to, expanded: true, expandedAt: now, updatedAt: now };
}

/**
 * expanded-review → escalated (system): the Winning Trio is below threshold (Inconclusive Panel).
 * Starts the Admin grace period (deadline = now + inconclusiveGraceHours).
 */
export function escalateJob(job: Job, actor: Actor, now: Instant): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'escalate', actor);
  const policy = requirePolicy(job);
  return {
    ...job,
    status: to,
    escalation: {
      startedAt: now,
      deadline: addHours(now, policy.inconclusiveGraceHours),
      resolvedAt: null,
      resolution: null,
      note: null,
    },
    updatedAt: now,
  };
}

function requireEscalation(job: Job): JobEscalation {
  if (job.escalation === null) {
    throw new InvariantViolationError('escalated-job-without-escalation');
  }
  return job.escalation;
}

/** escalated → delivered (admin): deliver the Winning Trio's ranking. Adds 'below-threshold'. */
export function approveEscalatedRanking(
  job: Job,
  input: DeliveryInput,
  actor: Actor,
  now: Instant,
): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'approve-ranking', actor);
  const escalation = requireEscalation(job);
  return deliver(
    { ...job, escalation: { ...escalation, resolvedAt: now, resolution: 'approve-ranking' } },
    to,
    input,
    ['below-threshold'],
    now,
  );
}

/**
 * escalated → delivered (admin): use a different trio of the five. ValidationError reason:required.
 * Adds 'below-threshold'.
 */
export function selectEscalatedTrio(
  job: Job,
  input: DeliveryInput & { readonly reason: string },
  actor: Actor,
  now: Instant,
): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'select-trio', actor);
  const escalation = requireEscalation(job);
  throwIfIssues(isBlank(input.reason) ? [{ path: 'reason', code: 'required' }] : []);
  return deliver(
    {
      ...job,
      escalation: { ...escalation, resolvedAt: now, resolution: 'select-trio', note: input.reason },
    },
    to,
    input,
    ['below-threshold'],
    now,
  );
}

/**
 * escalated → delivered (system) when the Inconclusive Panel's grace period has ended.
 * Guard 'grace-period-running' (now < deadline). Adds 'below-threshold'.
 */
export function expireEscalationGrace(
  job: Job,
  input: DeliveryInput,
  actor: Actor,
  now: Instant,
): Job {
  const to = assertTransition(JOB_MACHINE, job.status, 'grace-expired', actor);
  const escalation = requireEscalation(job);
  if (!isAtOrAfter(now, escalation.deadline)) {
    throw new GuardViolationError(['grace-period-running']);
  }
  return deliver(
    { ...job, escalation: { ...escalation, resolvedAt: now, resolution: 'grace-expired' } },
    to,
    input,
    ['below-threshold'],
    now,
  );
}
