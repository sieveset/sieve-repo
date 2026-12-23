import {
  assertTransition,
  defineMachine,
  isPositiveMoney,
  throwIfIssues,
  type Actor,
  type Instant,
  type JobId,
  type Money,
  type TransactionId,
  type UserId,
  type ValidationIssue,
} from '../../../shared/domain';

export const TRANSACTION_STATES = ['pending', 'succeeded', 'failed', 'cancelled'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATES)[number];

export const TRANSACTION_EVENTS = ['provider-succeeded', 'provider-failed', 'cancel'] as const;
export type TransactionEvent = (typeof TRANSACTION_EVENTS)[number];

export const TRANSACTION_MACHINE = defineMachine<TransactionStatus, TransactionEvent>({
  name: 'Transaction',
  states: TRANSACTION_STATES,
  events: TRANSACTION_EVENTS,
  terminal: ['succeeded', 'failed', 'cancelled'],
  transitions: [
    { from: ['pending'], event: 'provider-succeeded', to: 'succeeded', actors: ['system'] },
    { from: ['succeeded'], event: 'provider-succeeded', to: 'succeeded', actors: ['system'] },
    { from: ['pending'], event: 'provider-failed', to: 'failed', actors: ['system'] },
    { from: ['failed'], event: 'provider-failed', to: 'failed', actors: ['system'] },
    { from: ['pending'], event: 'cancel', to: 'cancelled', actors: ['system'] },
    { from: ['cancelled'], event: 'cancel', to: 'cancelled', actors: ['system'] },
  ],
});

export const TRANSACTION_KINDS = ['charge', 'refund', 'payout'] as const;
export type TransactionKind = (typeof TRANSACTION_KINDS)[number];

export const TRANSACTION_PURPOSES = [
  'evaluation-fee',
  'wallet-funding',
  'fee-refund',
  'reviewer-payout',
] as const;
export type TransactionPurpose = (typeof TRANSACTION_PURPOSES)[number];

export const PAYMENT_PROVIDERS = ['stripe', 'paypal'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

/** One operation with a payment provider (a charge, a refund, or a payout). */
export interface Transaction {
  readonly id: TransactionId;
  readonly kind: TransactionKind;
  readonly purpose: TransactionPurpose;
  readonly provider: PaymentProvider;
  readonly status: TransactionStatus;
  readonly amount: Money;
  /** The Client (charges, refunds) or Reviewer (payouts) the money relates to. */
  readonly userId: UserId;
  /** Set for 'evaluation-fee' and 'fee-refund'; null otherwise. */
  readonly jobId: JobId | null;
  /** Set only for kind 'refund': the charge being refunded. */
  readonly refundOf: TransactionId | null;
  /** Provider-side id (Checkout Session, PayPal order, refund id, transfer id). */
  readonly providerRef: string | null;
  /** Every provider event id already applied, for idempotent replays. */
  readonly processedEventIds: readonly string[];
  readonly failureReason: string | null;
  readonly createdAt: Instant;
  readonly updatedAt: Instant;
  readonly succeededAt: Instant | null;
  readonly failedAt: Instant | null;
  readonly cancelledAt: Instant | null;
}

export interface NewTransactionInput {
  readonly id: TransactionId;
  readonly kind: TransactionKind;
  readonly purpose: TransactionPurpose;
  readonly provider: PaymentProvider;
  readonly amount: Money;
  readonly userId: UserId;
  readonly jobId: JobId | null;
  readonly refundOf: TransactionId | null;
  readonly providerRef: string | null;
}

const PURPOSES_BY_KIND: Readonly<Record<TransactionKind, readonly TransactionPurpose[]>> = {
  charge: ['evaluation-fee', 'wallet-funding'],
  refund: ['fee-refund'],
  payout: ['reviewer-payout'],
};

/**
 * Creates a `pending` Transaction. Throws ValidationError with issue codes:
 * amount:not-positive, purpose:inconsistent-with-kind, jobId:required, jobId:must-be-null,
 * refundOf:required, refundOf:must-be-null, providerRef:empty.
 */
export function createTransaction(input: NewTransactionInput, now: Instant): Transaction {
  const issues: ValidationIssue[] = [];
  if (!isPositiveMoney(input.amount)) {
    issues.push({ path: 'amount', code: 'not-positive' });
  }
  if (!PURPOSES_BY_KIND[input.kind].includes(input.purpose)) {
    issues.push({ path: 'purpose', code: 'inconsistent-with-kind' });
  }
  const needsJob = input.purpose === 'evaluation-fee' || input.purpose === 'fee-refund';
  if (needsJob && input.jobId === null) {
    issues.push({ path: 'jobId', code: 'required' });
  }
  if (!needsJob && input.jobId !== null) {
    issues.push({ path: 'jobId', code: 'must-be-null' });
  }
  if (input.kind === 'refund' && input.refundOf === null) {
    issues.push({ path: 'refundOf', code: 'required' });
  }
  if (input.kind !== 'refund' && input.refundOf !== null) {
    issues.push({ path: 'refundOf', code: 'must-be-null' });
  }
  if (input.providerRef?.length === 0) {
    issues.push({ path: 'providerRef', code: 'empty' });
  }
  throwIfIssues(issues);
  return {
    ...input,
    status: 'pending',
    processedEventIds: [],
    failureReason: null,
    createdAt: now,
    updatedAt: now,
    succeededAt: null,
    failedAt: null,
    cancelledAt: null,
  };
}

/** Result of applying a provider event: `statusChanged` is false for replays and terminal self-transitions. */
export interface ProviderEventResult {
  readonly transaction: Transaction;
  readonly statusChanged: boolean;
}

/**
 * Applies a verified provider "succeeded" event.
 * - Event id already processed → returns the transaction unchanged, statusChanged false (no state check).
 * - Otherwise asserts the transition (pending→succeeded, or succeeded→succeeded as an idempotent no-op);
 *   failed/cancelled → IllegalTransitionError. The event id is recorded in both allowed cases.
 */
export function recordProviderSuccess(
  tx: Transaction,
  input: { readonly eventId: string },
  actor: Actor,
  now: Instant,
): ProviderEventResult {
  return recordProviderEvent(tx, input.eventId, 'provider-succeeded', actor, now, {
    succeededAt: now,
  });
}

/** Same rules as recordProviderSuccess, for a verified provider "failed" event. */
export function recordProviderFailure(
  tx: Transaction,
  input: { readonly eventId: string; readonly reason: string },
  actor: Actor,
  now: Instant,
): ProviderEventResult {
  return recordProviderEvent(tx, input.eventId, 'provider-failed', actor, now, {
    failureReason: input.reason,
    failedAt: now,
  });
}

/**
 * The idempotency rule shared by provider events: an already-processed event id changes nothing;
 * otherwise the transition is asserted, the event id recorded, and `onStatusChange` applied only when
 * the status actually changed.
 */
function recordProviderEvent(
  tx: Transaction,
  eventId: string,
  event: 'provider-succeeded' | 'provider-failed',
  actor: Actor,
  now: Instant,
  onStatusChange: Partial<Transaction>,
): ProviderEventResult {
  if (tx.processedEventIds.includes(eventId)) {
    return { transaction: tx, statusChanged: false };
  }
  const to = assertTransition(TRANSACTION_MACHINE, tx.status, event, actor);
  const statusChanged = to !== tx.status;
  return {
    transaction: {
      ...tx,
      ...(statusChanged ? onStatusChange : {}),
      status: to,
      processedEventIds: [...tx.processedEventIds, eventId],
      updatedAt: now,
    },
    statusChanged,
  };
}

/**
 * Sieve-initiated cancellation (only after the provider confirmed the session/order expired).
 * pending→cancelled; cancelled→cancelled is an idempotent no-op; anything else throws.
 */
export function cancelTransaction(
  tx: Transaction,
  actor: Actor,
  now: Instant,
): ProviderEventResult {
  const to = assertTransition(TRANSACTION_MACHINE, tx.status, 'cancel', actor);
  if (to === tx.status) {
    return { transaction: tx, statusChanged: false };
  }
  return {
    transaction: { ...tx, status: to, cancelledAt: now, updatedAt: now },
    statusChanged: true,
  };
}
