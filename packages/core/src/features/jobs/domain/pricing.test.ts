import { describe, expect, it } from 'vitest';
import { PRICING } from '../../../test-support/job-builders';
import { ValidationError } from '../../../shared/domain';
import { USD } from '../../../test-support/fixtures';
import {
  PANEL_TIERS,
  compareTiers,
  evaluationFee,
  freezePricing,
  isTierAtLeast,
  reviewerPayout,
  validatePricingSchedule,
  type PricingSchedule,
  amountDue,
  isFeeWaived,
  type JobPricing,
} from './index';
import { validationIssuesOf } from '../../../test-support/assertions';

const PILOT: PricingSchedule = { ...PRICING, version: 4, waiver: { program: 'pilot' } };

const WAIVED_PRICING: JobPricing = freezePricing('standard', PILOT);

describe('pricing', () => {
  it('tiers are ordered standard < senior', () => {
    expect(PANEL_TIERS).toEqual(['standard', 'senior']);
    expect(compareTiers('standard', 'senior')).toBeLessThan(0);
    expect(compareTiers('senior', 'standard')).toBeGreaterThan(0);
    expect(compareTiers('senior', 'senior')).toBe(0);
    expect(isTierAtLeast('senior', 'standard')).toBe(true);
    expect(isTierAtLeast('standard', 'standard')).toBe(true);
    expect(isTierAtLeast('standard', 'senior')).toBe(false);
  });

  it('fee and payout are pure lookups by tier', () => {
    expect(evaluationFee('standard', PRICING)).toEqual(USD(99_500));
    expect(evaluationFee('senior', PRICING)).toEqual(USD(132_000));
    expect(reviewerPayout('standard', PRICING)).toEqual(USD(15_500));
    expect(reviewerPayout('senior', PRICING)).toEqual(USD(26_000));
  });

  it('freezePricing snapshots tier, version and amounts', () => {
    expect(freezePricing('senior', PRICING)).toEqual({
      tier: 'senior',
      pricingVersion: 3,
      evaluationFee: USD(132_000),
      reviewerPayout: USD(26_000),
      waiver: null,
    });
  });

  it('validatePricingSchedule reports every problem', () => {
    const bad: PricingSchedule = {
      version: 0,
      tiers: {
        standard: { evaluationFee: USD(0), reviewerPayout: USD(-1) },
        senior: { evaluationFee: USD(10), reviewerPayout: { amountMinor: 5, currency: 'EUR' } },
      },
      waiver: null,
    };
    try {
      validatePricingSchedule(bad);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError);
      expect((e as ValidationError).issues.map((i) => `${i.path}:${i.code}`)).toEqual([
        'version:out-of-range',
        'tiers.standard.evaluationFee:not-positive',
        'tiers.standard.reviewerPayout:not-positive',
        'tiers.senior:currency-mismatch',
      ]);
    }
    expect(() => freezePricing('standard', bad)).toThrow(ValidationError);
    expect(() => {
      validatePricingSchedule({ ...PRICING, version: 1.5 });
    }).toThrow(ValidationError);
  });
});

describe('Fee Waiver: pricing', () => {
  it('freezePricing copies the waiver and keeps the list price', () => {
    expect(freezePricing('senior', PILOT)).toEqual({
      tier: 'senior',
      pricingVersion: 4,
      evaluationFee: USD(132_000),
      reviewerPayout: USD(26_000),
      waiver: { program: 'pilot' },
    });
    expect(freezePricing('senior', PRICING).waiver).toBeNull();
  });

  it('a waiver needs a program name', () => {
    expect(() => {
      validatePricingSchedule(PILOT);
    }).not.toThrow();
    expect(
      validationIssuesOf(() => {
        validatePricingSchedule({ ...PRICING, waiver: { program: '  ' } });
      }),
    ).toEqual(['waiver.program:required']);
  });

  it('amountDue is the fee, or zero in the same currency when waived', () => {
    const paid = freezePricing('standard', PRICING);
    expect(isFeeWaived(paid)).toBe(false);
    expect(amountDue(paid)).toEqual(USD(99_500));
    expect(isFeeWaived(WAIVED_PRICING)).toBe(true);
    expect(amountDue(WAIVED_PRICING)).toEqual(USD(0));
  });
});
