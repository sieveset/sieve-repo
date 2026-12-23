import {
  isPositiveMoney,
  throwIfIssues,
  zeroMoney,
  type Money,
  type ValidationIssue,
} from '../../../shared/domain';

/** Ordered from lowest to highest. Adding a tier later is a data change here plus pricing data. */
export const PANEL_TIERS = ['standard', 'senior'] as const;
export type PanelTier = (typeof PANEL_TIERS)[number];

/** Negative when a < b, zero when equal, positive when a > b (by position in PANEL_TIERS). */
export function compareTiers(a: PanelTier, b: PanelTier): number {
  return PANEL_TIERS.indexOf(a) - PANEL_TIERS.indexOf(b);
}

export function isTierAtLeast(tier: PanelTier, minimum: PanelTier): boolean {
  return compareTiers(tier, minimum) >= 0;
}

export interface TierPrice {
  readonly evaluationFee: Money;
  readonly reviewerPayout: Money;
}

/**
 * A schedule's standing instruction not to charge the Evaluation Fee (e.g. the pilot). Applies to every
 * Job approved under the schedule; never granted per Job. The fee keeps its list value.
 */
export interface FeeWaiver {
  readonly program: string;
}

/** Versioned, admin-editable price table. Passed into the domain; never a code constant. */
export interface PricingSchedule {
  readonly version: number;
  readonly tiers: Readonly<Record<PanelTier, TierPrice>>;
  /** null = Clients pay the Evaluation Fee. */
  readonly waiver: FeeWaiver | null;
}

/** The price a Job froze at approval. Refunds, payouts and audits read these values only. */
export interface JobPricing {
  readonly tier: PanelTier;
  readonly pricingVersion: number;
  /** The list price, kept even when waived. */
  readonly evaluationFee: Money;
  readonly reviewerPayout: Money;
  readonly waiver: FeeWaiver | null;
}

/**
 * Throws ValidationError: version:out-of-range (not a positive integer);
 * tiers.<tier>.evaluationFee:not-positive; tiers.<tier>.reviewerPayout:not-positive;
 * tiers.<tier>:currency-mismatch (fee and payout currencies differ);
 * waiver.program:required (waiver present with a blank program).
 */
export function validatePricingSchedule(schedule: PricingSchedule): void {
  const issues: ValidationIssue[] = [];
  if (!Number.isSafeInteger(schedule.version) || schedule.version < 1) {
    issues.push({ path: 'version', code: 'out-of-range' });
  }
  for (const tier of PANEL_TIERS) {
    const price = schedule.tiers[tier];
    if (!isPositiveMoney(price.evaluationFee)) {
      issues.push({ path: `tiers.${tier}.evaluationFee`, code: 'not-positive' });
    }
    if (!isPositiveMoney(price.reviewerPayout)) {
      issues.push({ path: `tiers.${tier}.reviewerPayout`, code: 'not-positive' });
    }
    if (price.evaluationFee.currency !== price.reviewerPayout.currency) {
      issues.push({ path: `tiers.${tier}`, code: 'currency-mismatch' });
    }
  }
  if (schedule.waiver !== null && schedule.waiver.program.trim() === '') {
    issues.push({ path: 'waiver.program', code: 'required' });
  }
  throwIfIssues(issues);
}

/** The Evaluation Fee for a tier. Never depends on budget, openings, or Expansion. */
export function evaluationFee(tier: PanelTier, schedule: PricingSchedule): Money {
  return schedule.tiers[tier].evaluationFee;
}

/** What each Reviewer is paid per accepted Review Assignment at this tier. */
export function reviewerPayout(tier: PanelTier, schedule: PricingSchedule): Money {
  return schedule.tiers[tier].reviewerPayout;
}

/** Validates the schedule and freezes the tier's prices and the schedule's Fee Waiver. */
export function freezePricing(tier: PanelTier, schedule: PricingSchedule): JobPricing {
  validatePricingSchedule(schedule);
  return {
    tier,
    pricingVersion: schedule.version,
    evaluationFee: evaluationFee(tier, schedule),
    reviewerPayout: reviewerPayout(tier, schedule),
    waiver: schedule.waiver,
  };
}

export function isFeeWaived(pricing: JobPricing): boolean {
  return pricing.waiver !== null;
}

/** What the Client must pay to publish: the Evaluation Fee, or zero (same currency) when waived. */
export function amountDue(pricing: JobPricing): Money {
  return isFeeWaived(pricing) ? zeroMoney(pricing.evaluationFee.currency) : pricing.evaluationFee;
}
