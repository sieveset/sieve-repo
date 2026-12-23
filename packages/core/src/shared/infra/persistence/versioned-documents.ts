import { z } from 'zod';
import { asUserId, type Instant, type UserId } from '../../domain';
import { docRef, type DocRef, type DocumentData, type DocumentReader, type Tx } from '../uow';
import { idSchema, instantSchema, instantToTimestamp } from './codecs';
import { CorruptDocumentError, parseDoc } from './parse-doc';
import { SCHEMA_VERSION, schemaVersionSchema } from './schema-version';

/** Who published a version and when. `publishedBy` is null for the system (e.g. the seed). */
export interface Publication {
  readonly publishedAt: Instant;
  readonly publishedBy: UserId | null;
}

export interface PublishedVersion<T> extends Publication {
  readonly value: T;
}

/** How one versioned collection stores its values: the mapper's toDoc and the schema it parses with. */
export interface VersionedCodec<T> {
  readonly toDoc: (value: T) => DocumentData;
  readonly schema: z.ZodType<T, z.ZodTypeDef, unknown>;
}

export interface VersionedCollections {
  /** One immutable document per version, with the version number as its id. */
  readonly versions: string;
  /** Holds the single `current` document: `{ currentVersion }`. */
  readonly pointer: string;
}

export interface VersionedDocumentsDeps {
  readonly reader: DocumentReader;
}

const POINTER_ID = 'current';

const pointerSchema = z.object({
  schemaVersion: schemaVersionSchema,
  currentVersion: z.number().int().positive(),
});

const publicationSchema = z.object({
  schemaVersion: schemaVersionSchema,
  publishedAt: instantSchema,
  publishedBy: idSchema(asUserId).nullable(),
});

/**
 * A versioned value, such as platform settings or a Pricing Schedule: immutable version documents
 * plus a "current" pointer. A new version is published by creating it and moving the pointer in one
 * unit of work. Reads take an optional Tx; writes stage on one.
 */
export class VersionedDocuments<T extends { readonly version: number }> {
  constructor(
    private readonly deps: VersionedDocumentsDeps,
    readonly collections: VersionedCollections,
    private readonly codec: VersionedCodec<T>,
  ) {}

  /** The version the pointer names, or undefined before anything is published. */
  async getCurrentVersion(tx?: Tx): Promise<number | undefined> {
    const data = await (tx ?? this.deps.reader).get(this.pointerRef());
    if (data === undefined) return undefined;
    return parseDoc(this.collections.pointer, POINTER_ID, pointerSchema, data).currentVersion;
  }

  /** The current value, or undefined before anything is published. */
  async getCurrent(tx?: Tx): Promise<T | undefined> {
    const version = await this.getCurrentVersion(tx);
    if (version === undefined) return undefined;
    const published = await this.getVersion(version, tx);
    if (published === undefined) {
      throw new CorruptDocumentError(this.collections.pointer, POINTER_ID, [
        {
          path: 'currentVersion',
          message: `names version ${String(version)}, which does not exist`,
        },
      ]);
    }
    return published.value;
  }

  /** One version with its publication, or undefined when it doesn't exist. */
  async getVersion(version: number, tx?: Tx): Promise<PublishedVersion<T> | undefined> {
    const data = await (tx ?? this.deps.reader).get(this.versionRef(version));
    if (data === undefined) return undefined;
    const id = String(version);
    const value = parseDoc(this.collections.versions, id, this.codec.schema, data);
    const { publishedAt, publishedBy } = parseDoc(
      this.collections.versions,
      id,
      publicationSchema,
      data,
    );
    return { value, publishedAt, publishedBy };
  }

  /** Stages the creation of `value.version`; the unit of work fails if that version exists. */
  createVersion(tx: Tx, value: T, publication: Publication): void {
    tx.create(this.versionRef(value.version), {
      ...this.codec.toDoc(value),
      schemaVersion: SCHEMA_VERSION,
      publishedAt: instantToTimestamp(publication.publishedAt),
      publishedBy: publication.publishedBy,
    });
  }

  /** Stages moving the pointer to `version`. */
  setCurrent(tx: Tx, version: number): void {
    tx.set(this.pointerRef(), { schemaVersion: SCHEMA_VERSION, currentVersion: version });
  }

  private pointerRef(): DocRef {
    return docRef(this.collections.pointer, POINTER_ID);
  }

  private versionRef(version: number): DocRef {
    return docRef(this.collections.versions, String(version));
  }
}
