import {
  InvariantViolationError,
  type Instant,
  type JobId,
  type JobPolicy,
  type Money,
  type RoleId,
  type UserId,
} from '../../../shared/domain';
import type { JobPricing, PanelTier } from './pricing';
import type { JobStatus } from './job-machine';

export const OPENINGS = [1, 2, 3] as const;
export type Openings = (typeof OPENINGS)[number];

/** Professional-visible budget. `fixed` means min === max. Has no role in pricing. */
export interface JobBudget {
  readonly kind: 'fixed' | 'range';
  readonly min: Money;
  readonly max: Money;
}

/** A screening question suggested by the Client; Sieve approves it (or not) at classification. */
export interface SuggestedQuestion {
  readonly id: string;
  readonly text: string;
}

export const CLASSIFICATION_METHODS = ['manual', 'rules', 'model'] as const;
export type ClassificationMethod = (typeof CLASSIFICATION_METHODS)[number];

/** Recorded at approval, from day one, as labelled data for a future automated classifier. */
export interface JobClassification {
  readonly proposedRoleId: RoleId;
  readonly proposedTier: PanelTier;
  readonly finalRoleId: RoleId;
  readonly minimumTier: PanelTier;
  readonly decidedBy: 'admin' | 'system';
  readonly deciderUserId: UserId | null;
  readonly method: ClassificationMethod;
  readonly confidence: number | null;
  readonly reason: string | null;
  readonly approvedQuestionIds: readonly string[];
  readonly decidedAt: Instant;
}

/** Seat counters for the capped Qualified Pool (see seats.ts). Never negative. */
export interface JobIntake {
  readonly passedCount: number;
  readonly runningCount: number;
  readonly heldCount: number;
}

export const DISCLOSURES = [
  'small-pool',
  'below-threshold',
  'tied-at-cutoff',
  'ranking-exhausted',
] as const;
export type Disclosure = (typeof DISCLOSURES)[number];

/** What the delivery step needs to know about the Shortlist built from the final ranking. */
export interface ShortlistSummary {
  /** Members delivered (every Application within the target, ties at the cut-off included). */
  readonly shortlistedCount: number;
  /** min(openings + 2, ranked pool) — see shortlistTarget. */
  readonly target: number;
}

export type EscalationResolution = 'approve-ranking' | 'select-trio' | 'grace-expired' | 'cancel';

export interface JobEscalation {
  readonly startedAt: Instant;
  readonly deadline: Instant;
  readonly resolvedAt: Instant | null;
  readonly resolution: EscalationResolution | null;
  readonly note: string | null;
}

export const CANCELLATION_REASONS = [
  // client
  'client-request',
  // system
  'pool-too-small',
  'client-decision-timeout',
  'no-available-candidates',
  'payment-window-expired',
  // admin
  'inconclusive-panel',
  'cannot-deliver',
  'policy-violation',
  'other',
] as const;
export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

/** The actor kinds the Job machine lets cancel a Job. */
export type JobCanceller = 'client' | 'admin' | 'system';

export interface JobCancellation {
  readonly by: JobCanceller;
  readonly byUserId: UserId | null;
  readonly reason: CancellationReason;
  readonly note: string | null;
  readonly refundDue: boolean;
  readonly at: Instant;
}

export interface Job {
  readonly id: JobId;
  readonly clientId: UserId;
  readonly status: JobStatus;

  // Wizard fields (editable only in 'draft').
  readonly title: string;
  readonly description: string;
  /** Rubric role proposed by the Client; replaced by the final role at approval. */
  readonly roleId: RoleId | null;
  readonly skills: readonly string[];
  readonly budget: JobBudget | null;
  readonly openings: Openings;
  /** Eligibility check "available to start by": null when the Client set no date. */
  readonly startBy: Instant | null;
  readonly requiredQualifications: readonly string[];
  readonly suggestedQuestions: readonly SuggestedQuestion[];
  /** The Panel Tier the Client chose. Must be >= minimumTier at approval. */
  readonly requestedTier: PanelTier | null;

  // Frozen at approval.
  readonly classification: JobClassification | null;
  readonly pricing: JobPricing | null;
  readonly policy: JobPolicy | null;

  // Pipeline facts.
  readonly intake: JobIntake;
  readonly extensionUsed: boolean;
  readonly expanded: boolean;
  readonly disclosures: readonly Disclosure[];
  readonly escalation: JobEscalation | null;
  readonly cancellation: JobCancellation | null;
  readonly returnNote: string | null;
  readonly rejectionReason: string | null;

  // Timestamps.
  readonly createdAt: Instant;
  readonly updatedAt: Instant;
  readonly submittedAt: Instant | null;
  readonly approvedAt: Instant | null;
  readonly publishedAt: Instant | null;
  readonly applicationsCloseAt: Instant | null;
  readonly intakeClosedAt: Instant | null;
  readonly clientDecisionDueAt: Instant | null;
  readonly panelStartedAt: Instant | null;
  readonly expandedAt: Instant | null;
  readonly deliveredAt: Instant | null;
  readonly cancelledAt: Instant | null;
  readonly rejectedAt: Instant | null;
}

/** Throws InvariantViolationError('job-policy-missing') if the Job has not been approved yet. */
export function requirePolicy(job: Job): JobPolicy {
  if (job.policy === null) {
    throw new InvariantViolationError('job-policy-missing');
  }
  return job.policy;
}

/** Throws InvariantViolationError('job-pricing-missing') if the Job has not been approved yet. */
export function requirePricing(job: Job): JobPricing {
  if (job.pricing === null) {
    throw new InvariantViolationError('job-pricing-missing');
  }
  return job.pricing;
}
