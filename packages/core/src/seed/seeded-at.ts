import { instant } from '../shared/domain';

/** 2026-12-01T00:00:00Z. Seed data never reads the clock, so every run writes the same values. */
export const SEEDED_AT = instant(1_796_083_200_000);
