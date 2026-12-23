import { isDeepStrictEqual } from 'node:util';
import type { VersionedDocuments } from '../shared/infra/persistence';
import type { UnitOfWork } from '../shared/infra/uow';
import type { SeedChange } from './report';
import { SEEDED_AT } from './seeded-at';

/** A stored version differs from the seed's. Versions are immutable, so the seed can't repair it. */
export class SeedVersionConflictError extends Error {
  constructor(record: string) {
    super(
      `${record} is already published with other content. Published versions never change: add a new version to the seed instead of editing this one`,
    );
    this.name = 'SeedVersionConflictError';
  }
}

export interface SeededVersions<T extends { readonly version: number }> {
  readonly repository: VersionedDocuments<T>;
  readonly versions: readonly T[];
  /** The version to make current, unless a newer one already is. */
  readonly current: number;
  /** Throws ValidationError. */
  readonly validate: (value: T) => void;
}

/** Creates the versions that are missing and moves the current pointer forward, never back. */
export async function seedVersions<T extends { readonly version: number }>(
  uow: UnitOfWork,
  { repository, versions, current, validate }: SeededVersions<T>,
): Promise<SeedChange[]> {
  versions.forEach(validate);
  return uow.run(async (tx) => {
    const changes: SeedChange[] = [];
    for (const version of versions) {
      const record = `${repository.collections.versions}/${String(version.version)}`;
      const stored = await repository.getVersion(version.version, tx);
      if (stored === undefined) {
        repository.createVersion(tx, version, { publishedAt: SEEDED_AT, publishedBy: null });
      } else if (!isDeepStrictEqual(stored.value, version)) {
        throw new SeedVersionConflictError(record);
      }
      changes.push({ record, outcome: stored === undefined ? 'created' : 'unchanged' });
    }

    const record = `${repository.collections.pointer}/current`;
    const storedCurrent = await repository.getCurrentVersion(tx);
    if (storedCurrent !== undefined && storedCurrent >= current) {
      return [...changes, { record, outcome: 'unchanged' }];
    }
    repository.setCurrent(tx, current);
    return [...changes, { record, outcome: storedCurrent === undefined ? 'created' : 'repaired' }];
  });
}
