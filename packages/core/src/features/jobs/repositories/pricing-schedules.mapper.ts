// Pricing Schedule versions <-> PricingSchedule (ADR-0006). Private to the jobs feature.
import type { Money } from '../../../shared/domain';
import type { VersionedCodec } from '../../../shared/infra/persistence';
import type { PricingSchedule, TierPrice } from '../domain';
import { pricingScheduleSchema } from './pricing-schedules.schema';

export const PRICING_SCHEDULE_CODEC: VersionedCodec<PricingSchedule> = {
  toDoc: (schedule) => ({
    version: schedule.version,
    tiers: {
      standard: tierToDoc(schedule.tiers.standard),
      senior: tierToDoc(schedule.tiers.senior),
    },
    waiver: schedule.waiver === null ? null : { program: schedule.waiver.program },
  }),
  schema: pricingScheduleSchema,
};

function tierToDoc(price: TierPrice) {
  return {
    evaluationFee: moneyToDoc(price.evaluationFee),
    reviewerPayout: moneyToDoc(price.reviewerPayout),
  };
}

function moneyToDoc({ amountMinor, currency }: Money) {
  return { amountMinor, currency };
}
