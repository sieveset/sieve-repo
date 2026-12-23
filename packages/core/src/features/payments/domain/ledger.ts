import {
  GuardViolationError,
  InvariantViolationError,
  ValidationError,
  addMoney,
  compareMoney,
  isPositiveMoney,
  money,
  zeroMoney,
  type Currency,
  type Instant,
  type JobId,
  type Money,
  type PostingId,
  type ReviewAssignmentId,
  type TransactionId,
  type UserId,
} from '../../../shared/domain';
import type { PaymentProvider, Transaction } from './transaction';

export type ClientWalletAccount = `client-wallet:${string}`;
export type ReviewerWalletAccount = `reviewer-wallet:${string}`;
export type PayoutInFlightAccount = `payout-in-flight:${string}`;
export type SystemAccount =
  | 'sieve:revenue'
  | 'sieve:reviewer-expense'
  | 'provider:stripe-clearing'
  | 'provider:paypal-clearing';
export type LedgerAccount =
  ClientWalletAccount | ReviewerWalletAccount | PayoutInFlightAccount | SystemAccount;

export const SIEVE_REVENUE: SystemAccount = 'sieve:revenue';
export const SIEVE_REVIEWER_EXPENSE: SystemAccount = 'sieve:reviewer-expense';

export function clientWalletAccount(userId: UserId): ClientWalletAccount {
  return `client-wallet:${userId}`;
}
export function reviewerWalletAccount(userId: UserId): ReviewerWalletAccount {
  return `reviewer-wallet:${userId}`;
}
export function payoutInFlightAccount(userId: UserId): PayoutInFlightAccount {
  return `payout-in-flight:${userId}`;
}
export function providerClearingAccount(provider: PaymentProvider): SystemAccount {
  return provider === 'stripe' ? 'provider:stripe-clearing' : 'provider:paypal-clearing';
}

/**
 * User accounts are written only by that user's own events (low write rate), so a cached balance
 * document is safe for them. System accounts never get a cached balance document.
 */
export function isUserAccount(account: LedgerAccount): boolean {
  return (
    account.startsWith('client-wallet:') ||
    account.startsWith('reviewer-wallet:') ||
    account.startsWith('payout-in-flight:')
  );
}

export const POSTING_KINDS = [
  'fee-paid-by-card',
  'wallet-funded',
  'fee-paid-from-wallet',
  'review-accepted',
  'assignment-cancelled-paid',
  'payout-requested',
  'payout-succeeded',
  'payout-failed',
  'card-fee-refunded',
  'wallet-fee-refunded',
] as const;
export type PostingKind = (typeof POSTING_KINDS)[number];

/** One signed movement on one account. Negative = value leaves the account, positive = value enters. */
export interface LedgerEntry {
  readonly account: LedgerAccount;
  readonly amountMinor: number;
  readonly currency: Currency;
}

/** A balanced set of entries recording one business event. `key` makes posting idempotent. */
export interface Posting {
  readonly id: PostingId;
  readonly key: string;
  readonly kind: PostingKind;
  readonly entries: readonly LedgerEntry[];
  readonly postedAt: Instant;
  readonly transactionId: TransactionId | null;
  readonly jobId: JobId | null;
  readonly assignmentId: ReviewAssignmentId | null;
}

/** Idempotency keys. The same business event always produces the same key. */
export const postingKeys = {
  feeCharge: (transactionId: TransactionId): string => `fee-charge:${transactionId}`,
  walletFunding: (transactionId: TransactionId): string => `wallet-funding:${transactionId}`,
  feeFromWallet: (jobId: JobId): string => `fee-wallet:${jobId}`,
  reviewAccepted: (assignmentId: ReviewAssignmentId): string => `review-accepted:${assignmentId}`,
  assignmentCancelledPaid: (assignmentId: ReviewAssignmentId): string =>
    `assignment-cancelled-paid:${assignmentId}`,
  payoutRequested: (transactionId: TransactionId): string => `payout-requested:${transactionId}`,
  payoutSucceeded: (transactionId: TransactionId): string => `payout-succeeded:${transactionId}`,
  payoutFailed: (transactionId: TransactionId): string => `payout-failed:${transactionId}`,
  cardFeeRefund: (refundTransactionId: TransactionId): string =>
    `fee-refund:${refundTransactionId}`,
  walletFeeRefund: (jobId: JobId): string => `fee-refund-wallet:${jobId}`,
};

/**
 * Throws InvariantViolationError unless: at least two entries; every amount is a non-zero safe
 * integer; one currency; amounts sum to exactly zero.
 */
export function assertBalanced(posting: Posting): void {
  if (posting.entries.length < 2) {
    throw new InvariantViolationError('posting-needs-two-entries');
  }
  const first = posting.entries[0];
  let sum = 0;
  for (const entry of posting.entries) {
    if (!Number.isSafeInteger(entry.amountMinor) || entry.amountMinor === 0) {
      throw new InvariantViolationError('posting-entry-amount-invalid');
    }
    if (entry.currency !== first?.currency) {
      throw new InvariantViolationError('posting-mixed-currency');
    }
    sum += entry.amountMinor;
  }
  if (sum !== 0) {
    throw new InvariantViolationError('posting-unbalanced');
  }
}

interface MovementInput {
  readonly id: PostingId;
  readonly key: string;
  readonly kind: PostingKind;
  readonly from: LedgerAccount;
  readonly to: LedgerAccount;
  readonly amount: Money;
  readonly now: Instant;
  readonly transactionId: TransactionId | null;
  readonly jobId: JobId | null;
  readonly assignmentId: ReviewAssignmentId | null;
}

/** "from → to" of `amount`: from gets −amount, to gets +amount. Amount must be positive. */
function movement(input: MovementInput): Posting {
  if (!isPositiveMoney(input.amount)) {
    throw new ValidationError([{ path: 'amount', code: 'not-positive' }]);
  }
  const posting: Posting = {
    id: input.id,
    key: input.key,
    kind: input.kind,
    entries: [
      {
        account: input.from,
        amountMinor: -input.amount.amountMinor,
        currency: input.amount.currency,
      },
      { account: input.to, amountMinor: input.amount.amountMinor, currency: input.amount.currency },
    ],
    postedAt: input.now,
    transactionId: input.transactionId,
    jobId: input.jobId,
    assignmentId: input.assignmentId,
  };
  assertBalanced(posting);
  return posting;
}

function requireTransaction(
  tx: Transaction,
  expected: {
    kind: Transaction['kind'];
    purpose: Transaction['purpose'];
    status: Transaction['status'];
  },
): void {
  if (tx.kind !== expected.kind || tx.purpose !== expected.purpose) {
    throw new InvariantViolationError('posting-transaction-kind-mismatch');
  }
  if (tx.status !== expected.status) {
    throw new InvariantViolationError('posting-transaction-status-mismatch');
  }
}

function requireJobId(tx: Transaction): JobId {
  if (tx.jobId === null) {
    throw new InvariantViolationError('posting-transaction-missing-job');
  }
  return tx.jobId;
}

/** Card-paid Evaluation Fee (charge succeeded): provider clearing → sieve:revenue. */
export function postFeePaidByCard(input: {
  readonly postingId: PostingId;
  readonly transaction: Transaction;
  readonly now: Instant;
}): Posting {
  const tx = input.transaction;
  requireTransaction(tx, { kind: 'charge', purpose: 'evaluation-fee', status: 'succeeded' });
  return movement({
    id: input.postingId,
    key: postingKeys.feeCharge(tx.id),
    kind: 'fee-paid-by-card',
    from: providerClearingAccount(tx.provider),
    to: SIEVE_REVENUE,
    amount: tx.amount,
    now: input.now,
    transactionId: tx.id,
    jobId: requireJobId(tx),
    assignmentId: null,
  });
}

/** Wallet funding (charge succeeded): provider clearing → client wallet. */
export function postWalletFunded(input: {
  readonly postingId: PostingId;
  readonly transaction: Transaction;
  readonly now: Instant;
}): Posting {
  const tx = input.transaction;
  requireTransaction(tx, { kind: 'charge', purpose: 'wallet-funding', status: 'succeeded' });
  return movement({
    id: input.postingId,
    key: postingKeys.walletFunding(tx.id),
    kind: 'wallet-funded',
    from: providerClearingAccount(tx.provider),
    to: clientWalletAccount(tx.userId),
    amount: tx.amount,
    now: input.now,
    transactionId: tx.id,
    jobId: null,
    assignmentId: null,
  });
}

/**
 * Evaluation Fee paid from the Client's Wallet (no provider involved): client wallet → sieve:revenue.
 * Throws GuardViolationError(['insufficient-balance']) when clientBalance < amount.
 */
export function postFeePaidFromWallet(input: {
  readonly postingId: PostingId;
  readonly jobId: JobId;
  readonly clientId: UserId;
  readonly amount: Money;
  readonly clientBalance: Money;
  readonly now: Instant;
}): Posting {
  if (compareMoney(input.clientBalance, input.amount) < 0) {
    throw new GuardViolationError(['insufficient-balance']);
  }
  return movement({
    id: input.postingId,
    key: postingKeys.feeFromWallet(input.jobId),
    kind: 'fee-paid-from-wallet',
    from: clientWalletAccount(input.clientId),
    to: SIEVE_REVENUE,
    amount: input.amount,
    now: input.now,
    transactionId: null,
    jobId: input.jobId,
    assignmentId: null,
  });
}

/** Review accepted: sieve:reviewer-expense → reviewer wallet (amount = the Job's frozen reviewerPayout). */
export function postReviewAccepted(input: {
  readonly postingId: PostingId;
  readonly assignmentId: ReviewAssignmentId;
  readonly jobId: JobId;
  readonly reviewerId: UserId;
  readonly amount: Money;
  readonly now: Instant;
}): Posting {
  return movement({
    id: input.postingId,
    key: postingKeys.reviewAccepted(input.assignmentId),
    kind: 'review-accepted',
    from: SIEVE_REVIEWER_EXPENSE,
    to: reviewerWalletAccount(input.reviewerId),
    amount: input.amount,
    now: input.now,
    transactionId: null,
    jobId: input.jobId,
    assignmentId: input.assignmentId,
  });
}

/** Job cancelled mid-review (assignment released-paid): sieve:reviewer-expense → reviewer wallet. */
export function postAssignmentCancelledPaid(input: {
  readonly postingId: PostingId;
  readonly assignmentId: ReviewAssignmentId;
  readonly jobId: JobId;
  readonly reviewerId: UserId;
  readonly amount: Money;
  readonly now: Instant;
}): Posting {
  return movement({
    id: input.postingId,
    key: postingKeys.assignmentCancelledPaid(input.assignmentId),
    kind: 'assignment-cancelled-paid',
    from: SIEVE_REVIEWER_EXPENSE,
    to: reviewerWalletAccount(input.reviewerId),
    amount: input.amount,
    now: input.now,
    transactionId: null,
    jobId: input.jobId,
    assignmentId: input.assignmentId,
  });
}

/**
 * Payout requested (payout transaction still pending): reviewer wallet → payout-in-flight.
 * Throws GuardViolationError(['insufficient-balance']) when reviewerBalance < amount.
 */
export function postPayoutRequested(input: {
  readonly postingId: PostingId;
  readonly transaction: Transaction;
  readonly reviewerBalance: Money;
  readonly now: Instant;
}): Posting {
  const tx = input.transaction;
  requireTransaction(tx, { kind: 'payout', purpose: 'reviewer-payout', status: 'pending' });
  if (compareMoney(input.reviewerBalance, tx.amount) < 0) {
    throw new GuardViolationError(['insufficient-balance']);
  }
  return movement({
    id: input.postingId,
    key: postingKeys.payoutRequested(tx.id),
    kind: 'payout-requested',
    from: reviewerWalletAccount(tx.userId),
    to: payoutInFlightAccount(tx.userId),
    amount: tx.amount,
    now: input.now,
    transactionId: tx.id,
    jobId: null,
    assignmentId: null,
  });
}

/** Payout confirmed by the provider: payout-in-flight → provider clearing. */
export function postPayoutSucceeded(input: {
  readonly postingId: PostingId;
  readonly transaction: Transaction;
  readonly now: Instant;
}): Posting {
  const tx = input.transaction;
  requireTransaction(tx, { kind: 'payout', purpose: 'reviewer-payout', status: 'succeeded' });
  return movement({
    id: input.postingId,
    key: postingKeys.payoutSucceeded(tx.id),
    kind: 'payout-succeeded',
    from: payoutInFlightAccount(tx.userId),
    to: providerClearingAccount(tx.provider),
    amount: tx.amount,
    now: input.now,
    transactionId: tx.id,
    jobId: null,
    assignmentId: null,
  });
}

/** Payout failed at the provider: payout-in-flight → reviewer wallet (money returned). */
export function postPayoutFailed(input: {
  readonly postingId: PostingId;
  readonly transaction: Transaction;
  readonly now: Instant;
}): Posting {
  const tx = input.transaction;
  requireTransaction(tx, { kind: 'payout', purpose: 'reviewer-payout', status: 'failed' });
  return movement({
    id: input.postingId,
    key: postingKeys.payoutFailed(tx.id),
    kind: 'payout-failed',
    from: payoutInFlightAccount(tx.userId),
    to: reviewerWalletAccount(tx.userId),
    amount: tx.amount,
    now: input.now,
    transactionId: tx.id,
    jobId: null,
    assignmentId: null,
  });
}

/** Card refund confirmed (refund transaction succeeded): sieve:revenue → provider clearing. */
export function postCardFeeRefunded(input: {
  readonly postingId: PostingId;
  readonly refundTransaction: Transaction;
  readonly now: Instant;
}): Posting {
  const tx = input.refundTransaction;
  requireTransaction(tx, { kind: 'refund', purpose: 'fee-refund', status: 'succeeded' });
  return movement({
    id: input.postingId,
    key: postingKeys.cardFeeRefund(tx.id),
    kind: 'card-fee-refunded',
    from: SIEVE_REVENUE,
    to: providerClearingAccount(tx.provider),
    amount: tx.amount,
    now: input.now,
    transactionId: tx.id,
    jobId: requireJobId(tx),
    assignmentId: null,
  });
}

/** Refund of a Wallet-paid fee (immediate, no provider): sieve:revenue → client wallet. */
export function postWalletFeeRefunded(input: {
  readonly postingId: PostingId;
  readonly jobId: JobId;
  readonly clientId: UserId;
  readonly amount: Money;
  readonly now: Instant;
}): Posting {
  return movement({
    id: input.postingId,
    key: postingKeys.walletFeeRefund(input.jobId),
    kind: 'wallet-fee-refunded',
    from: SIEVE_REVENUE,
    to: clientWalletAccount(input.clientId),
    amount: input.amount,
    now: input.now,
    transactionId: null,
    jobId: input.jobId,
    assignmentId: null,
  });
}

/** The account's balance after applying `posting` to `balance` (entries for other accounts are ignored). */
export function applyPostingToBalance(
  account: LedgerAccount,
  balance: Money,
  posting: Posting,
): Money {
  let result = balance;
  for (const entry of posting.entries) {
    if (entry.account === account) {
      result = addMoney(result, money(entry.amountMinor, entry.currency));
    }
  }
  return result;
}

/** Balance of `account` computed from scratch over `postings`. */
export function balanceOf(
  account: LedgerAccount,
  postings: readonly Posting[],
  currency: Currency = 'USD',
): Money {
  return postings.reduce<Money>(
    (acc, posting) => applyPostingToBalance(account, acc, posting),
    zeroMoney(currency),
  );
}

/** Sum of every entry of every posting. Must always be zero (nightly integrity check). */
export function ledgerNetTotal(postings: readonly Posting[]): number {
  let sum = 0;
  for (const posting of postings) {
    for (const entry of posting.entries) {
      sum += entry.amountMinor;
    }
  }
  return sum;
}
