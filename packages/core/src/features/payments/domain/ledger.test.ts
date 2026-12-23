import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  GuardViolationError,
  InvariantViolationError,
  SYSTEM_ACTOR,
  ValidationError,
} from '../../../shared/domain';
import {
  CLIENT_ID,
  REVIEWER_ID,
  T0,
  USD,
  assignmentId,
  jobId,
  postingId,
  transactionId,
} from '../../../test-support/fixtures';
import {
  POSTING_KINDS,
  SIEVE_REVENUE,
  SIEVE_REVIEWER_EXPENSE,
  applyPostingToBalance,
  assertBalanced,
  balanceOf,
  cancelTransaction,
  clientWalletAccount,
  createTransaction,
  isUserAccount,
  ledgerNetTotal,
  payoutInFlightAccount,
  postAssignmentCancelledPaid,
  postCardFeeRefunded,
  postFeePaidByCard,
  postFeePaidFromWallet,
  postPayoutFailed,
  postPayoutRequested,
  postPayoutSucceeded,
  postReviewAccepted,
  postWalletFeeRefunded,
  postWalletFunded,
  postingKeys,
  providerClearingAccount,
  recordProviderFailure,
  recordProviderSuccess,
  reviewerWalletAccount,
  type NewTransactionInput,
  type Posting,
  type Transaction,
} from './index';

const P = postingId('p-1');
const J = jobId('job-1');
const A = assignmentId('asg-1');

function tx(
  input: Partial<NewTransactionInput>,
  outcome: 'pending' | 'succeeded' | 'failed' = 'succeeded',
): Transaction {
  const pending = createTransaction(
    {
      id: transactionId('tx-1'),
      kind: 'charge',
      purpose: 'evaluation-fee',
      provider: 'stripe',
      amount: USD(99_500),
      userId: CLIENT_ID,
      jobId: J,
      refundOf: null,
      providerRef: null,
      ...input,
    },
    T0,
  );
  if (outcome === 'pending') return pending;
  if (outcome === 'failed') {
    return recordProviderFailure(pending, { eventId: 'e', reason: 'r' }, SYSTEM_ACTOR, T0)
      .transaction;
  }
  return recordProviderSuccess(pending, { eventId: 'e' }, SYSTEM_ACTOR, T0).transaction;
}

const PAYOUT: Partial<NewTransactionInput> = {
  id: transactionId('tx-po'),
  kind: 'payout',
  purpose: 'reviewer-payout',
  userId: REVIEWER_ID,
  jobId: null,
  amount: USD(15_500),
};

function movements(p: Posting): string[] {
  return p.entries.map((e) => `${e.account}:${String(e.amountMinor)}`);
}

describe('accounts and keys', () => {
  it('account names', () => {
    expect(clientWalletAccount(CLIENT_ID)).toBe('client-wallet:client-1');
    expect(reviewerWalletAccount(REVIEWER_ID)).toBe('reviewer-wallet:rev-1');
    expect(payoutInFlightAccount(REVIEWER_ID)).toBe('payout-in-flight:rev-1');
    expect(providerClearingAccount('stripe')).toBe('provider:stripe-clearing');
    expect(providerClearingAccount('paypal')).toBe('provider:paypal-clearing');
    expect(SIEVE_REVENUE).toBe('sieve:revenue');
    expect(SIEVE_REVIEWER_EXPENSE).toBe('sieve:reviewer-expense');
  });

  it('only user accounts get cached balances', () => {
    expect(isUserAccount(clientWalletAccount(CLIENT_ID))).toBe(true);
    expect(isUserAccount(reviewerWalletAccount(REVIEWER_ID))).toBe(true);
    expect(isUserAccount(payoutInFlightAccount(REVIEWER_ID))).toBe(true);
    expect(isUserAccount(SIEVE_REVENUE)).toBe(false);
    expect(isUserAccount(providerClearingAccount('stripe'))).toBe(false);
  });

  it('posting kinds and idempotency keys', () => {
    expect(POSTING_KINDS).toHaveLength(10);
    const t = transactionId('t');
    expect(postingKeys.feeCharge(t)).toBe('fee-charge:t');
    expect(postingKeys.walletFunding(t)).toBe('wallet-funding:t');
    expect(postingKeys.feeFromWallet(J)).toBe('fee-wallet:job-1');
    expect(postingKeys.reviewAccepted(A)).toBe('review-accepted:asg-1');
    expect(postingKeys.assignmentCancelledPaid(A)).toBe('assignment-cancelled-paid:asg-1');
    expect(postingKeys.payoutRequested(t)).toBe('payout-requested:t');
    expect(postingKeys.payoutSucceeded(t)).toBe('payout-succeeded:t');
    expect(postingKeys.payoutFailed(t)).toBe('payout-failed:t');
    expect(postingKeys.cardFeeRefund(t)).toBe('fee-refund:t');
    expect(postingKeys.walletFeeRefund(J)).toBe('fee-refund-wallet:job-1');
  });
});

describe('posting builders (from → to)', () => {
  it('fee paid by card: clearing → revenue', () => {
    const p = postFeePaidByCard({ postingId: P, transaction: tx({}), now: T0 });
    expect(p.kind).toBe('fee-paid-by-card');
    expect(p.key).toBe('fee-charge:tx-1');
    expect(p.jobId).toBe(J);
    expect(p.transactionId).toBe(transactionId('tx-1'));
    expect(p.assignmentId).toBeNull();
    expect(p.postedAt).toBe(T0);
    expect(movements(p)).toEqual(['provider:stripe-clearing:-99500', 'sieve:revenue:99500']);
  });

  it('fee paid by card via PayPal uses the PayPal clearing account', () => {
    const p = postFeePaidByCard({ postingId: P, transaction: tx({ provider: 'paypal' }), now: T0 });
    expect(movements(p)[0]).toBe('provider:paypal-clearing:-99500');
  });

  it('wallet funded: clearing → client wallet', () => {
    const p = postWalletFunded({
      postingId: P,
      transaction: tx({ purpose: 'wallet-funding', jobId: null, amount: USD(200_000) }),
      now: T0,
    });
    expect(p.kind).toBe('wallet-funded');
    expect(p.jobId).toBeNull();
    expect(movements(p)).toEqual([
      'provider:stripe-clearing:-200000',
      'client-wallet:client-1:200000',
    ]);
  });

  it('fee paid from wallet: client wallet → revenue, only with enough balance', () => {
    const p = postFeePaidFromWallet({
      postingId: P,
      jobId: J,
      clientId: CLIENT_ID,
      amount: USD(99_500),
      clientBalance: USD(99_500),
      now: T0,
    });
    expect(p.key).toBe('fee-wallet:job-1');
    expect(p.transactionId).toBeNull();
    expect(movements(p)).toEqual(['client-wallet:client-1:-99500', 'sieve:revenue:99500']);
    expect(() =>
      postFeePaidFromWallet({
        postingId: P,
        jobId: J,
        clientId: CLIENT_ID,
        amount: USD(99_500),
        clientBalance: USD(99_499),
        now: T0,
      }),
    ).toThrow(GuardViolationError);
  });

  it('review accepted and assignment cancelled-paid: reviewer expense → reviewer wallet', () => {
    const base = {
      postingId: P,
      assignmentId: A,
      jobId: J,
      reviewerId: REVIEWER_ID,
      amount: USD(15_500),
      now: T0,
    };
    const accepted = postReviewAccepted(base);
    expect(accepted.key).toBe('review-accepted:asg-1');
    expect(accepted.assignmentId).toBe(A);
    expect(movements(accepted)).toEqual([
      'sieve:reviewer-expense:-15500',
      'reviewer-wallet:rev-1:15500',
    ]);
    const cancelledPaid = postAssignmentCancelledPaid(base);
    expect(cancelledPaid.kind).toBe('assignment-cancelled-paid');
    expect(cancelledPaid.key).toBe('assignment-cancelled-paid:asg-1');
    expect(movements(cancelledPaid)).toEqual(movements(accepted));
  });

  it('payout lifecycle: requested, succeeded, failed', () => {
    const requested = postPayoutRequested({
      postingId: P,
      transaction: tx(PAYOUT, 'pending'),
      reviewerBalance: USD(20_000),
      now: T0,
    });
    expect(movements(requested)).toEqual([
      'reviewer-wallet:rev-1:-15500',
      'payout-in-flight:rev-1:15500',
    ]);
    expect(() =>
      postPayoutRequested({
        postingId: P,
        transaction: tx(PAYOUT, 'pending'),
        reviewerBalance: USD(100),
        now: T0,
      }),
    ).toThrow(GuardViolationError);
    const ok = postPayoutSucceeded({ postingId: P, transaction: tx(PAYOUT, 'succeeded'), now: T0 });
    expect(movements(ok)).toEqual([
      'payout-in-flight:rev-1:-15500',
      'provider:stripe-clearing:15500',
    ]);
    const failed = postPayoutFailed({ postingId: P, transaction: tx(PAYOUT, 'failed'), now: T0 });
    expect(movements(failed)).toEqual([
      'payout-in-flight:rev-1:-15500',
      'reviewer-wallet:rev-1:15500',
    ]);
  });

  it('refunds: card refund revenue → clearing; wallet refund revenue → client wallet', () => {
    const refund = tx({
      id: transactionId('tx-rf'),
      kind: 'refund',
      purpose: 'fee-refund',
      refundOf: transactionId('tx-1'),
    });
    const card = postCardFeeRefunded({ postingId: P, refundTransaction: refund, now: T0 });
    expect(card.key).toBe('fee-refund:tx-rf');
    expect(movements(card)).toEqual(['sieve:revenue:-99500', 'provider:stripe-clearing:99500']);
    const wallet = postWalletFeeRefunded({
      postingId: P,
      jobId: J,
      clientId: CLIENT_ID,
      amount: USD(99_500),
      now: T0,
    });
    expect(wallet.key).toBe('fee-refund-wallet:job-1');
    expect(movements(wallet)).toEqual(['sieve:revenue:-99500', 'client-wallet:client-1:99500']);
  });

  it('builders refuse the wrong transaction kind, purpose or status', () => {
    const inv = (fn: () => unknown, invariant: string) => {
      try {
        fn();
        expect.unreachable();
      } catch (e) {
        expect(e).toBeInstanceOf(InvariantViolationError);
        expect((e as InvariantViolationError).invariant).toBe(invariant);
      }
    };
    inv(
      () => postFeePaidByCard({ postingId: P, transaction: tx({}, 'pending'), now: T0 }),
      'posting-transaction-status-mismatch',
    );
    inv(
      () =>
        postFeePaidByCard({
          postingId: P,
          transaction: tx({ purpose: 'wallet-funding', jobId: null }),
          now: T0,
        }),
      'posting-transaction-kind-mismatch',
    );
    inv(
      () => postWalletFunded({ postingId: P, transaction: tx({}), now: T0 }),
      'posting-transaction-kind-mismatch',
    );
    inv(
      () => postPayoutSucceeded({ postingId: P, transaction: tx(PAYOUT, 'pending'), now: T0 }),
      'posting-transaction-status-mismatch',
    );
    inv(
      () => postPayoutFailed({ postingId: P, transaction: tx(PAYOUT, 'succeeded'), now: T0 }),
      'posting-transaction-status-mismatch',
    );
    inv(
      () =>
        postPayoutRequested({
          postingId: P,
          transaction: tx({}, 'pending'),
          reviewerBalance: USD(1e9),
          now: T0,
        }),
      'posting-transaction-kind-mismatch',
    );
    inv(
      () => postCardFeeRefunded({ postingId: P, refundTransaction: tx({}), now: T0 }),
      'posting-transaction-kind-mismatch',
    );
    const noJob: Transaction = { ...tx({}), jobId: null };
    inv(
      () => postFeePaidByCard({ postingId: P, transaction: noJob, now: T0 }),
      'posting-transaction-missing-job',
    );
    const cancelled = cancelTransaction(tx({}, 'pending'), SYSTEM_ACTOR, T0).transaction;
    inv(
      () => postFeePaidByCard({ postingId: P, transaction: cancelled, now: T0 }),
      'posting-transaction-status-mismatch',
    );
  });

  it('amounts must be positive', () => {
    expect(() =>
      postReviewAccepted({
        postingId: P,
        assignmentId: A,
        jobId: J,
        reviewerId: REVIEWER_ID,
        amount: USD(0),
        now: T0,
      }),
    ).toThrow(ValidationError);
  });
});

describe('balance and integrity', () => {
  const base: Posting = postReviewAccepted({
    postingId: P,
    assignmentId: A,
    jobId: J,
    reviewerId: REVIEWER_ID,
    amount: USD(100),
    now: T0,
  });

  it('assertBalanced accepts balanced postings and rejects malformed ones', () => {
    expect(() => {
      assertBalanced(base);
    }).not.toThrow();
    const inv = (p: Posting, invariant: string) => {
      try {
        assertBalanced(p);
        expect.unreachable();
      } catch (e) {
        expect((e as InvariantViolationError).invariant).toBe(invariant);
      }
    };
    const [a, b] = base.entries as [Posting['entries'][number], Posting['entries'][number]];
    inv({ ...base, entries: [a] }, 'posting-needs-two-entries');
    inv({ ...base, entries: [a, { ...b, amountMinor: 99 }] }, 'posting-unbalanced');
    inv({ ...base, entries: [a, { ...b, currency: 'EUR' }] }, 'posting-mixed-currency');
    inv(
      {
        ...base,
        entries: [
          { ...a, amountMinor: 0 },
          { ...b, amountMinor: 0 },
        ],
      },
      'posting-entry-amount-invalid',
    );
    inv(
      {
        ...base,
        entries: [
          { ...a, amountMinor: -0.5 },
          { ...b, amountMinor: 0.5 },
        ],
      },
      'posting-entry-amount-invalid',
    );
  });

  it('balances are derived from postings', () => {
    const wallet = reviewerWalletAccount(REVIEWER_ID);
    expect(applyPostingToBalance(wallet, USD(50), base)).toEqual(USD(150));
    expect(applyPostingToBalance(SIEVE_REVENUE, USD(50), base)).toEqual(USD(50));
    expect(balanceOf(wallet, [base, base])).toEqual(USD(200));
    expect(balanceOf(SIEVE_REVIEWER_EXPENSE, [base, base])).toEqual(USD(-200));
    expect(balanceOf(wallet, [])).toEqual(USD(0));
    expect(ledgerNetTotal([base, base])).toBe(0);
  });

  it('property: any sequence of builder postings nets to zero', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 10_000_000 }), { minLength: 1, maxLength: 30 }),
        (amounts) => {
          const postings = amounts.map((amount, i) =>
            i % 2 === 0
              ? postReviewAccepted({
                  postingId: P,
                  assignmentId: A,
                  jobId: J,
                  reviewerId: REVIEWER_ID,
                  amount: USD(amount),
                  now: T0,
                })
              : postWalletFeeRefunded({
                  postingId: P,
                  jobId: J,
                  clientId: CLIENT_ID,
                  amount: USD(amount),
                  now: T0,
                }),
          );
          expect(ledgerNetTotal(postings)).toBe(0);
          const total = amounts.filter((_, i) => i % 2 === 0).reduce((s, a) => s + a, 0);
          expect(balanceOf(reviewerWalletAccount(REVIEWER_ID), postings)).toEqual(USD(total));
        },
      ),
    );
  });
});
