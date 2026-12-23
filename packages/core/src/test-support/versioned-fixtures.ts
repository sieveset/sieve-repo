// Fixtures for the versioned repositories' contract suite (versioned-repository.contract.ts).
import { Timestamp } from 'firebase-admin/firestore';
import { createPricingScheduleRepository, type PricingSchedule } from '../features/jobs';
import {
  asRoleId,
  DEFAULT_PLATFORM_SETTINGS,
  money,
  type PlatformSettings,
} from '../shared/domain';
import { createPlatformSettingsRepository } from '../shared/infra/settings';
import type { VersionedRepositoryFixture } from './versioned-repository.contract';

/** Stored next to every version's fields. */
const PUBLICATION_FIELDS = {
  schemaVersion: 1,
  publishedAt: new Timestamp(1_764_712_800, 0),
  publishedBy: null,
};

export const PLATFORM_SETTINGS_FIXTURE: VersionedRepositoryFixture<PlatformSettings> = {
  name: 'PlatformSettingsRepository',
  versionsCollection: 'platformSettingsVersions',
  pointerCollection: 'platformSettings',
  make: (reader) => createPlatformSettingsRepository({ reader }),
  first: {
    ...DEFAULT_PLATFORM_SETTINGS,
    version: 1,
    passMarks: [{ roleId: asRoleId('data-analyst'), passMark: 7 }],
    reviewAcceptance: 'manual',
    panelAggregation: 'median',
    tieHandling: 'keep-ties',
    agreementMethod: 'item',
    occcThreshold: 0.65,
  },
  second: DEFAULT_PLATFORM_SETTINGS,
  corruptVersion: {
    ...PUBLICATION_FIELDS,
    ...DEFAULT_PLATFORM_SETTINGS,
    version: 1,
    tieHandling: 'coin-flip',
  },
};

const PILOT: PricingSchedule = {
  version: 1,
  tiers: {
    standard: { evaluationFee: money(150_000), reviewerPayout: money(15_500) },
    senior: { evaluationFee: money(250_000), reviewerPayout: money(26_000) },
  },
  waiver: { program: 'pilot' },
};

export const PRICING_SCHEDULE_FIXTURE: VersionedRepositoryFixture<PricingSchedule> = {
  name: 'PricingScheduleRepository',
  versionsCollection: 'pricingScheduleVersions',
  pointerCollection: 'pricingSchedules',
  make: (reader) => createPricingScheduleRepository({ reader }),
  first: PILOT,
  second: { ...PILOT, version: 2, waiver: null },
  corruptVersion: {
    ...PUBLICATION_FIELDS,
    version: 1,
    tiers: {
      standard: {
        evaluationFee: { amountMinor: 1500.5, currency: 'USD' },
        reviewerPayout: { amountMinor: 15_500, currency: 'USD' },
      },
      senior: {
        evaluationFee: { amountMinor: 250_000, currency: 'USD' },
        reviewerPayout: { amountMinor: 26_000, currency: 'USD' },
      },
    },
    waiver: null,
  },
};
