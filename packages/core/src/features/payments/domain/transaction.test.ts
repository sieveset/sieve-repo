import { describe, expect, it } from 'vitest';
import { IllegalTransitionError, SYSTEM_ACTOR, ValidationError } from '../../../shared/domain';
import {
  CLIENT,
  CLIENT_ID,
  REVIEWER_ID,
  T0,
  USD,
  at,
  jobId,
  transactionId,
} from '../../../test-support/fixtures';
import { describeMachineTable } from '../../../test-support/machine-harness';
import {
  TRANSACTION_MACHINE,
  cancelTransaction,
  createTransaction,
  recordProviderFailure,
  recordProviderSuccess,
  type NewTransactionInput,
  type Transaction,
} from './index';

describeMachineTable('Transaction machine table', TRANSACTION_MACHINE, {
  states: ['pending', 'succeeded', 'failed', 'cancelled'],
  events: ['provider-succeeded', 'provider-failed', 'cancel'],
  terminal: ['succeeded', 'failed', 'cancelled'],
  rows: [
    { from: 'pending', event: 'provider-succeeded', to: 'succeeded', actors: ['system'] },
    { from: 'succeeded', event: 'provider-succeeded', to: 'succeeded', actors: ['system'] },
    { from: 'pending', event: 'provider-failed', to: 'failed', actors: ['system'] },
    { from: 'failed', event: 'provider-failed', to: 'failed', actors: ['system'] },
    { from: 'pending', event: 'cancel', to: 'cancelled', actors: ['system'] },
    { from: 'cancelled', event: 'cancel', to: 'cancelled', actors: ['system'] },
  ],
});

const FEE: NewTransactionInput = {
  id: transactionId('tx-1'),
  kind: 'charge',
  purpose: 'evaluation-fee',
  provider: 'stripe',
  amount: USD(99_500),
  userId: CLIENT_ID,
  jobId: jobId('job-1'),
  refundOf: null,
  providerRef: 'cs_test_1',
};

function issues(fn: () => unknown): string[] {
  try {
    fn();
    return [];
  } catch (e) {
    expect(e).toBeInstanceOf(ValidationError);
    return (e as ValidationError).issues.map((i) => `${i.path}:${i.code}`);
  }
}

describe('createTransaction', () => {
  it('creates a pending transaction with empty event history', () => {
    const tx = createTransaction(FEE, T0);
    expect(tx).toEqual({
      ...FEE,
      status: 'pending',
      processedEventIds: [],
      failureReason: null,
      createdAt: T0,
      updatedAt: T0,
      succeededAt: null,
      failedAt: null,
      cancelledAt: null,
    });
  });

  it('accepts every valid kind/purpose combination', () => {
    expect(createTransaction({ ...FEE, purpose: 'wallet-funding', jobId: null }, T0).status).toBe(
      'pending',
    );
    expect(
      createTransaction(
        { ...FEE, kind: 'refund', purpose: 'fee-refund', refundOf: transactionId('tx-0') },
        T0,
      ).kind,
    ).toBe('refund');
    expect(
      createTransaction(
        {
          ...FEE,
          kind: 'payout',
          purpose: 'reviewer-payout',
          jobId: null,
          userId: REVIEWER_ID,
          providerRef: null,
        },
        T0,
      ).kind,
    ).toBe('payout');
  });

  it('validates amount, kind/purpose, job, refund and provider ref (all issues together)', () => {
    expect(issues(() => createTransaction({ ...FEE, amount: USD(0) }, T0))).toEqual([
      'amount:not-positive',
    ]);
    expect(issues(() => createTransaction({ ...FEE, purpose: 'reviewer-payout' }, T0))).toEqual([
      'purpose:inconsistent-with-kind',
      'jobId:must-be-null',
    ]);
    expect(issues(() => createTransaction({ ...FEE, jobId: null }, T0))).toEqual([
      'jobId:required',
    ]);
    expect(
      issues(() => createTransaction({ ...FEE, kind: 'refund', purpose: 'fee-refund' }, T0)),
    ).toEqual(['refundOf:required']);
    expect(
      issues(() => createTransaction({ ...FEE, refundOf: transactionId('tx-0') }, T0)),
    ).toEqual(['refundOf:must-be-null']);
    expect(issues(() => createTransaction({ ...FEE, providerRef: '' }, T0))).toEqual([
      'providerRef:empty',
    ]);
  });
});

describe('provider events are idempotent', () => {
  const pending = (): Transaction => createTransaction(FEE, T0);

  it('pending → succeeded records the event and timestamp', () => {
    const r = recordProviderSuccess(pending(), { eventId: 'evt_1' }, SYSTEM_ACTOR, at(1));
    expect(r.statusChanged).toBe(true);
    expect(r.transaction.status).toBe('succeeded');
    expect(r.transaction.succeededAt).toBe(at(1));
    expect(r.transaction.updatedAt).toBe(at(1));
    expect(r.transaction.processedEventIds).toEqual(['evt_1']);
  });

  it('replaying the same event id is a no-op returning the same object', () => {
    const once = recordProviderSuccess(
      pending(),
      { eventId: 'evt_1' },
      SYSTEM_ACTOR,
      at(1),
    ).transaction;
    const again = recordProviderSuccess(once, { eventId: 'evt_1' }, SYSTEM_ACTOR, at(2));
    expect(again.statusChanged).toBe(false);
    expect(again.transaction).toBe(once);
    const failReplay = recordProviderFailure(
      once,
      { eventId: 'evt_1', reason: 'x' },
      SYSTEM_ACTOR,
      at(2),
    );
    expect(failReplay.transaction).toBe(once);
  });

  it('a different success event on a succeeded transaction is a legal no-op that is still recorded', () => {
    const once = recordProviderSuccess(
      pending(),
      { eventId: 'evt_1' },
      SYSTEM_ACTOR,
      at(1),
    ).transaction;
    const r = recordProviderSuccess(once, { eventId: 'evt_2' }, SYSTEM_ACTOR, at(2));
    expect(r.statusChanged).toBe(false);
    expect(r.transaction.status).toBe('succeeded');
    expect(r.transaction.succeededAt).toBe(at(1));
    expect(r.transaction.processedEventIds).toEqual(['evt_1', 'evt_2']);
  });

  it('failed → succeeded and succeeded → failed are illegal', () => {
    const failed = recordProviderFailure(
      pending(),
      { eventId: 'evt_f', reason: 'expired' },
      SYSTEM_ACTOR,
      at(1),
    ).transaction;
    expect(failed.status).toBe('failed');
    expect(failed.failureReason).toBe('expired');
    expect(failed.failedAt).toBe(at(1));
    expect(() => recordProviderSuccess(failed, { eventId: 'evt_s' }, SYSTEM_ACTOR, at(2))).toThrow(
      IllegalTransitionError,
    );
    const succeeded = recordProviderSuccess(
      pending(),
      { eventId: 'evt_s' },
      SYSTEM_ACTOR,
      at(1),
    ).transaction;
    expect(() =>
      recordProviderFailure(succeeded, { eventId: 'evt_f', reason: 'x' }, SYSTEM_ACTOR, at(2)),
    ).toThrow(IllegalTransitionError);
  });

  it('a second failure event keeps the first reason', () => {
    const failed = recordProviderFailure(
      pending(),
      { eventId: 'e1', reason: 'first' },
      SYSTEM_ACTOR,
      at(1),
    ).transaction;
    const r = recordProviderFailure(
      failed,
      { eventId: 'e2', reason: 'second' },
      SYSTEM_ACTOR,
      at(2),
    );
    expect(r.statusChanged).toBe(false);
    expect(r.transaction.failureReason).toBe('first');
    expect(r.transaction.failedAt).toBe(at(1));
    expect(r.transaction.processedEventIds).toEqual(['e1', 'e2']);
  });

  it('only the system may apply provider events', () => {
    expect(() => recordProviderSuccess(pending(), { eventId: 'e' }, CLIENT, at(1))).toThrow();
  });

  it('cancel: pending → cancelled; replay no-op; cancelled → succeeded illegal', () => {
    const r = cancelTransaction(pending(), SYSTEM_ACTOR, at(1));
    expect(r.statusChanged).toBe(true);
    expect(r.transaction.status).toBe('cancelled');
    expect(r.transaction.cancelledAt).toBe(at(1));
    const again = cancelTransaction(r.transaction, SYSTEM_ACTOR, at(2));
    expect(again.statusChanged).toBe(false);
    expect(again.transaction).toBe(r.transaction);
    expect(() =>
      recordProviderSuccess(r.transaction, { eventId: 'late' }, SYSTEM_ACTOR, at(3)),
    ).toThrow(IllegalTransitionError);
    const succeeded = recordProviderSuccess(
      pending(),
      { eventId: 's' },
      SYSTEM_ACTOR,
      at(1),
    ).transaction;
    expect(() => cancelTransaction(succeeded, SYSTEM_ACTOR, at(2))).toThrow(IllegalTransitionError);
  });
});
