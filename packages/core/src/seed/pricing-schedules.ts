import {
  createPricingScheduleRepository,
  validatePricingSchedule,
  type PricingSchedule,
} from '../features/jobs';
import { money } from '../shared/domain';
import type { SeedDocumentsDeps } from './documents';
import type { SeedChange } from './report';
import { seedVersions } from './versions';

/** The schedule without a Fee Waiver. Not current: for seed modules that need a paid Job. */
export const SEED_PAID_PRICING_VERSION = 1;
/** The pilot schedule, which waives the Evaluation Fee. Current, so it must be the highest version. */
export const SEED_PILOT_PRICING_VERSION = 2;

// Not final: docs/feature_docs/sieve_pilot_spec_scope_evaluation_pricing.md. Versions are immutable,
// so when the prices change, add new versions and leave these alone.
const TIERS: PricingSchedule['tiers'] = {
  standard: { evaluationFee: money(99_500), reviewerPayout: money(15_500) },
  senior: { evaluationFee: money(132_000), reviewerPayout: money(26_000) },
};

export function seedPricingSchedules({ uow, reader }: SeedDocumentsDeps): Promise<SeedChange[]> {
  return seedVersions(uow, {
    repository: createPricingScheduleRepository({ reader }),
    versions: [
      { version: SEED_PAID_PRICING_VERSION, tiers: TIERS, waiver: null },
      { version: SEED_PILOT_PRICING_VERSION, tiers: TIERS, waiver: { program: 'pilot' } },
    ],
    current: SEED_PILOT_PRICING_VERSION,
    validate: validatePricingSchedule,
  });
}
