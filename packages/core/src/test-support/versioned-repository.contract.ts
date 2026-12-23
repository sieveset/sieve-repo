// One behavioural suite for a versioned repository (versions plus a "current" pointer), run on the
// in-memory fake (project core) and on Firestore (project core-firestore). Each versioned
// repository runs it with its own fixtures.
import { describe, expect, it } from 'vitest';
import { asUserId, instant } from '../shared/domain';
import {
  CorruptDocumentError,
  type Publication,
  type VersionedDocuments,
} from '../shared/infra/persistence';
import {
  docRef,
  DocumentAlreadyExistsError,
  type DocumentData,
  type DocumentReader,
  type UnitOfWork,
  type UnitOfWorkDeps,
} from '../shared/infra/uow';
import { FakeIdGenerator } from './fake-id-generator';
import { FakeLogger } from './fake-logger';
import type { Backend } from './unit-of-work.contract';

export interface VersionedRepositoryFixture<T extends { readonly version: number }> {
  /** The repository's name, for the suite title. */
  readonly name: string;
  readonly versionsCollection: string;
  readonly pointerCollection: string;
  readonly make: (reader: DocumentReader) => VersionedDocuments<T>;
  /** Two distinct values at versions 1 and 2. */
  readonly first: T;
  readonly second: T;
  /** A stored version document that doesn't match the schema. */
  readonly corruptVersion: DocumentData;
}

const BY_ADMIN: Publication = {
  publishedAt: instant(1_764_712_800_123),
  publishedBy: asUserId('seed-admin'),
};
const BY_SYSTEM: Publication = { publishedAt: instant(1_764_799_200_000), publishedBy: null };

export function describeVersionedRepositoryContract<T extends { readonly version: number }>(
  backend: string,
  makeBackend: (deps: UnitOfWorkDeps) => Backend,
  fixture: VersionedRepositoryFixture<T>,
): void {
  const { first, second } = fixture;

  function setup() {
    const { uow, reader } = makeBackend({
      ids: new FakeIdGenerator('uow'),
      logger: new FakeLogger(),
    });
    return { uow, repository: fixture.make(reader) };
  }

  /** Creates the given versions and points current at `current`, in one unit of work. */
  function publish(
    uow: UnitOfWork,
    repository: VersionedDocuments<T>,
    values: readonly T[],
    current: number,
  ): Promise<void> {
    return uow.run((tx) => {
      for (const value of values) repository.createVersion(tx, value, BY_ADMIN);
      repository.setCurrent(tx, current);
      return Promise.resolve();
    });
  }

  function storeRaw(uow: UnitOfWork, collection: string, id: string, data: DocumentData) {
    return uow.run((tx) => {
      tx.set(docRef(collection, id), data);
      return Promise.resolve();
    });
  }

  describe(`${fixture.name} contract (${backend})`, () => {
    it('has no current value and no current version before anything is published', async () => {
      const { repository } = setup();

      await expect(repository.getCurrent()).resolves.toBeUndefined();
      await expect(repository.getCurrentVersion()).resolves.toBeUndefined();
    });

    it('gets back the current value exactly once it is published', async () => {
      const { uow, repository } = setup();

      await publish(uow, repository, [first], first.version);

      await expect(repository.getCurrent()).resolves.toEqual(first);
      await expect(repository.getCurrentVersion()).resolves.toBe(first.version);
    });

    it('follows the pointer, not the newest version', async () => {
      const { uow, repository } = setup();

      await publish(uow, repository, [first, second], first.version);

      await expect(repository.getCurrent()).resolves.toEqual(first);
    });

    it('gets any version with who published it and when', async () => {
      const { uow, repository } = setup();
      await uow.run((tx) => {
        repository.createVersion(tx, first, BY_ADMIN);
        repository.createVersion(tx, second, BY_SYSTEM);
        return Promise.resolve();
      });

      await expect(repository.getVersion(first.version)).resolves.toEqual({
        value: first,
        ...BY_ADMIN,
      });
      await expect(repository.getVersion(second.version)).resolves.toEqual({
        value: second,
        ...BY_SYSTEM,
      });
      await expect(repository.getVersion(99)).resolves.toBeUndefined();
    });

    it('reads the current version inside a unit of work', async () => {
      const { uow, repository } = setup();
      await publish(uow, repository, [first], first.version);

      await expect(uow.run((tx) => repository.getCurrentVersion(tx))).resolves.toBe(first.version);
      await expect(uow.run((tx) => repository.getCurrent(tx))).resolves.toEqual(first);
    });

    it('never overwrites a version: creating it again fails and keeps the original', async () => {
      const { uow, repository } = setup();
      await publish(uow, repository, [first], first.version);

      const again = uow.run((tx) => {
        repository.createVersion(tx, { ...second, version: first.version }, BY_SYSTEM);
        return Promise.resolve();
      });

      await expect(again).rejects.toThrow(DocumentAlreadyExistsError);
      await expect(repository.getVersion(first.version)).resolves.toEqual({
        value: first,
        ...BY_ADMIN,
      });
    });

    it('refuses to read a version document that does not match the schema, naming it', async () => {
      const { uow, repository } = setup();
      await storeRaw(uow, fixture.versionsCollection, '1', fixture.corruptVersion);
      await uow.run((tx) => {
        repository.setCurrent(tx, 1);
        return Promise.resolve();
      });

      await expect(repository.getVersion(1)).rejects.toThrow(
        expect.objectContaining({ collection: fixture.versionsCollection, id: '1' }),
      );
      await expect(repository.getCurrent()).rejects.toThrow(CorruptDocumentError);
    });

    it('refuses a pointer that does not match the schema, naming it', async () => {
      const { uow, repository } = setup();
      await storeRaw(uow, fixture.pointerCollection, 'current', { currentVersion: '1' });

      await expect(repository.getCurrentVersion()).rejects.toThrow(
        expect.objectContaining({ collection: fixture.pointerCollection, id: 'current' }),
      );
    });

    it('refuses a pointer to a version that does not exist, naming the pointer', async () => {
      const { uow, repository } = setup();
      await uow.run((tx) => {
        repository.setCurrent(tx, 3);
        return Promise.resolve();
      });

      await expect(repository.getCurrent()).rejects.toThrow(
        expect.objectContaining({ collection: fixture.pointerCollection, id: 'current' }),
      );
    });
  });
}
