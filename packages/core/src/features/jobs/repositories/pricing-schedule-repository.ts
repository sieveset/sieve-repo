import { VersionedDocuments, type VersionedDocumentsDeps } from '../../../shared/infra/persistence';
import type { PricingSchedule } from '../domain';
import { PRICING_SCHEDULE_CODEC } from './pricing-schedules.mapper';

/** Versions in `pricingScheduleVersions/{N}`, the pointer at `pricingSchedules/current`. */
export type PricingScheduleRepository = VersionedDocuments<PricingSchedule>;

export function createPricingScheduleRepository(
  deps: VersionedDocumentsDeps,
): PricingScheduleRepository {
  return new VersionedDocuments(
    deps,
    { versions: 'pricingScheduleVersions', pointer: 'pricingSchedules' },
    PRICING_SCHEDULE_CODEC,
  );
}
