import type { UserId } from '../shared/domain';
import type { SeedPasswordSource } from './options';

/** What the seed did to one record, such as `users/seed-client`. */
export interface SeedChange {
  readonly record: string;
  readonly outcome: 'created' | 'repaired' | 'unchanged';
}

export interface SeedReport {
  readonly changes: readonly SeedChange[];
  readonly password: {
    /** Where new accounts' password came from. The report never holds the password itself. */
    readonly source: SeedPasswordSource;
    /** Accounts that already existed. Delete one and seed again to change its password. */
    readonly keptFor: readonly UserId[];
  };
}
