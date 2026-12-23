import { describe, expect, it } from 'vitest';
import { PRICING, jobIn } from '../../../test-support/job-builders';
import { SYSTEM_ACTOR, addDays, addHours, addMinutes } from '../../../shared/domain';
import { validationIssuesOf, invariantOf } from '../../../test-support/assertions';
import { T0, at } from '../../../test-support/fixtures';
import {
  decideEscalationExpiry,
  decidePoolSettlement,
  escalateJob,
  isPaymentWindowExpired,
  paymentWindowClosesAt,
  refundDueOnCancel,
  shortlistTarget,
  type Job,
  freezePricing,
  type JobPricing,
  type PricingSchedule,
} from './index';

const CLOSE = addDays(T0, 7);

const SETTLE = addMinutes(CLOSE, 30);

const settling = (passed: number, extra: Partial<Job> = {}): Job =>
  jobIn('pool-settling', {
    intake: { passedCount: passed, runningCount: 0, heldCount: 0 },
    ...extra,
  });

const PILOT: PricingSchedule = { ...PRICING, version: 4, waiver: { program: 'pilot' } };

const WAIVED_PRICING: JobPricing = freezePricing('standard', PILOT);

const waived = (status: Job['status'], extra: Partial<Job> = {}): Job =>
  jobIn(status, { pricing: WAIVED_PRICING, ...extra });

describe('decidePoolSettlement', () => {
  it('not-applicable outside pool-settling', () => {
    expect(decidePoolSettlement(jobIn('accepting-applications'), SETTLE)).toBe('not-applicable');
    expect(
      decidePoolSettlement(jobIn('pool-settling', { applicationsCloseAt: null }), SETTLE),
    ).toBe('not-applicable');
  });

  it('waits until close + session minutes and no running sessions or holds', () => {
    expect(decidePoolSettlement(settling(9), addMinutes(SETTLE, -1))).toBe('wait');
    expect(
      decidePoolSettlement(
        settling(9, { intake: { passedCount: 9, runningCount: 1, heldCount: 0 } }),
        SETTLE,
      ),
    ).toBe('wait');
    expect(
      decidePoolSettlement(
        settling(9, { intake: { passedCount: 9, runningCount: 0, heldCount: 1 } }),
        SETTLE,
      ),
    ).toBe('wait');
  });

  it('openings 1: 5+ starts the panel; below that extend once, then decide or cancel', () => {
    expect(decidePoolSettlement(settling(5), SETTLE)).toBe('start-panel');
    expect(decidePoolSettlement(settling(4), SETTLE)).toBe('extend');
    expect(decidePoolSettlement(settling(4, { extensionUsed: true }), SETTLE)).toBe(
      'request-decision',
    );
    expect(decidePoolSettlement(settling(3, { extensionUsed: true }), SETTLE)).toBe(
      'cancel-refund',
    );
    expect(decidePoolSettlement(settling(0, { extensionUsed: true }), SETTLE)).toBe(
      'cancel-refund',
    );
  });

  it('openings 3 needs 7', () => {
    expect(decidePoolSettlement(settling(7, { openings: 3 }), SETTLE)).toBe('start-panel');
    expect(decidePoolSettlement(settling(6, { openings: 3, extensionUsed: true }), SETTLE)).toBe(
      'request-decision',
    );
  });
});

describe('refundDueOnCancel', () => {
  it('client: refunded only before Panel Start', () => {
    expect(refundDueOnCancel(jobIn('accepting-applications'), 'client', null)).toBe(true);
    expect(refundDueOnCancel(jobIn('awaiting-client-decision'), 'client', null)).toBe(true);
    expect(refundDueOnCancel(jobIn('in-review'), 'client', null)).toBe(false);
  });
  it('system: always refunded', () => {
    expect(refundDueOnCancel(jobIn('in-review'), 'system', null)).toBe(true);
  });
  it('admin: decides explicitly', () => {
    expect(refundDueOnCancel(jobIn('in-review'), 'admin', true)).toBe(true);
    expect(refundDueOnCancel(jobIn('in-review'), 'admin', false)).toBe(false);
    expect(validationIssuesOf(() => refundDueOnCancel(jobIn('in-review'), 'admin', null))).toEqual([
      'adminRefund:required',
    ]);
  });
});

describe('decideEscalationExpiry', () => {
  it('delivers the Winning Trio ranking once the grace period has ended', () => {
    expect(decideEscalationExpiry(jobIn('in-review'), at(30))).toBe('not-escalated');
    expect(decideEscalationExpiry(jobIn('escalated'), at(30))).toBe('not-escalated');
    const inconclusive = escalateJob(jobIn('expanded-review'), SYSTEM_ACTOR, at(14));
    expect(decideEscalationExpiry(inconclusive, addHours(at(14), 23))).toBe('not-due');
    expect(decideEscalationExpiry(inconclusive, addHours(at(14), 24))).toBe('deliver-ranking');
  });
});

describe('delivery rules', () => {
  it('shortlistTarget = min(openings + 2, ranked)', () => {
    expect(shortlistTarget(jobIn('in-review'), 10)).toBe(3);
    expect(shortlistTarget(jobIn('in-review', { openings: 3 }), 10)).toBe(5);
    expect(shortlistTarget(jobIn('in-review', { openings: 3 }), 4)).toBe(4);
    expect(shortlistTarget(jobIn('in-review'), 0)).toBe(0);
  });

  it('paymentWindowClosesAt: approvedAt + paymentWindowDays; null before approval', () => {
    expect(paymentWindowClosesAt(jobIn('awaiting-payment'))).toBe(at(30));
    expect(paymentWindowClosesAt(jobIn('awaiting-payment', { approvedAt: null }))).toBeNull();
  });
  it('isPaymentWindowExpired', () => {
    expect(isPaymentWindowExpired(jobIn('awaiting-payment'), at(29))).toBe(false);
    expect(isPaymentWindowExpired(jobIn('awaiting-payment'), at(30))).toBe(true);
    expect(isPaymentWindowExpired(jobIn('accepting-applications'), at(60))).toBe(false);
    expect(isPaymentWindowExpired(jobIn('awaiting-payment', { approvedAt: null }), at(60))).toBe(
      false,
    );
  });
});

describe('Fee Waiver: payment window', () => {
  it('a waived Job never expires unpaid', () => {
    expect(isPaymentWindowExpired(waived('awaiting-payment'), at(60))).toBe(false);
    expect(isPaymentWindowExpired(jobIn('awaiting-payment'), at(60))).toBe(true);
  });
});

describe('Fee Waiver: refundDueOnCancel', () => {
  it('refundDueOnCancel is false for every actor that may cancel', () => {
    expect(refundDueOnCancel(waived('accepting-applications'), 'client', null)).toBe(false);
    expect(refundDueOnCancel(waived('pool-settling'), 'system', null)).toBe(false);
    expect(refundDueOnCancel(waived('in-review'), 'admin', null)).toBe(false);
    expect(refundDueOnCancel(waived('in-review'), 'admin', false)).toBe(false);
  });

  it('an admin cannot ask to refund a waived fee', () => {
    expect(validationIssuesOf(() => refundDueOnCancel(waived('in-review'), 'admin', true))).toEqual(
      ['adminRefund:fee-waived'],
    );
  });

  it('refundDueOnCancel requires frozen pricing', () => {
    expect(
      invariantOf(() => refundDueOnCancel(jobIn('in-review', { pricing: null }), 'client', null)),
    ).toBe('job-pricing-missing');
  });
});
