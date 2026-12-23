// The stored shape of a Pricing Schedule version (ADR-0006). Private to the jobs feature.
import { z } from 'zod';
import { moneySchema } from '../../../shared/infra/persistence';
import type { PricingSchedule } from '../domain';

const tierPriceSchema = z.object({ evaluationFee: moneySchema, reviewerPayout: moneySchema });

export const pricingScheduleSchema: z.ZodType<PricingSchedule, z.ZodTypeDef, unknown> = z.object({
  version: z.number().int().safe(),
  tiers: z.object({ standard: tierPriceSchema, senior: tierPriceSchema }),
  waiver: z.object({ program: z.string() }).nullable(),
});
