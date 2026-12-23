import type { Config } from '../shared/infra/config';
import type { DocumentReader, UnitOfWork } from '../shared/infra/uow';
import type { SeedAuth } from './accounts';
import { seedLegacyCategories } from './legacy-categories';
import { parseSeedOptions, type Env } from './options';
import type { SeedReport } from './report';
import { seedPlatformSettings } from './platform-settings';
import { seedPricingSchedules } from './pricing-schedules';
import { seedUsers } from './users';

export interface SeedDeps {
  /** The config the Firebase clients below were created from: it names the project being written to. */
  readonly config: Config;
  /** Where SEED_PASSWORD and SEED_EMAIL_TEMPLATE come from. */
  readonly env: Env;
  readonly auth: SeedAuth;
  readonly uow: UnitOfWork;
  readonly reader: DocumentReader;
}

/**
 * Fills a dev project with the users, settings and prices development needs. Safe to run again: it
 * repairs the records it owns and changes nothing else. SeedRefusedError, before any write, for a
 * project it may not write to or a bad option. SeedVersionConflictError if a published version differs
 * from the seed's.
 */
export async function runSeed(deps: SeedDeps): Promise<SeedReport> {
  const options = parseSeedOptions(deps.config, deps.env);
  const settings = await seedPlatformSettings(deps);
  const pricing = await seedPricingSchedules(deps);
  const users = await seedUsers(deps, options);
  const categories = await seedLegacyCategories(deps);
  return {
    changes: [...settings, ...pricing, ...users.changes, ...categories],
    password: { source: options.passwordSource, keptFor: users.passwordKeptFor },
  };
}
