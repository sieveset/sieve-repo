import type { Brand } from '../../domain';
import type { IdGenerator } from '../ids';
import type { Logger } from '../logger';

/** A document's fields as stored: what `toDoc` produces and `fromDoc` parses (ADR-0006). */
export type DocumentData = Readonly<Record<string, unknown>>;

/** A document path, `collection/id` (subcollections add more pairs). Build it with docRef. */
export type DocRef = Brand<string, 'DocRef'>;

export function docRef(collection: string, id: string, ...subcollectionPairs: string[]): DocRef {
  const segments = [collection, id, ...subcollectionPairs];
  if (segments.length % 2 !== 0) {
    throw new TypeError(
      `A document path needs an id after every collection: ${segments.join('/')}`,
    );
  }
  const invalidSegment = segments.find((segment) => segment === '' || segment.includes('/'));
  if (invalidSegment !== undefined) {
    throw new TypeError(`Invalid document path segment ${JSON.stringify(invalidSegment)}`);
  }
  return segments.join('/') as DocRef;
}

/**
 * Reads one document by path. A Tx is one (reading inside its transaction); outside any unit of
 * work, repositories read through the backend's reader, so their reads take an optional Tx:
 * `(tx ?? reader).get(ref)`.
 */
export interface DocumentReader {
  /** The document's data, or undefined when it doesn't exist. */
  get(ref: DocRef): Promise<DocumentData | undefined>;
}

/**
 * One attempt of a unit of work. Repositories read and stage writes through it. Writes are
 * buffered and applied after `work` returns, so reads and writes may come in any order. Two rules
 * keep that safe: reading a document already staged in this Tx throws ReadAfterStagedWriteError
 * (pass the domain object along instead), and a second write to one document throws
 * DuplicateStagedWriteError. Using the Tx after its attempt has ended throws TxClosedError.
 *
 * Field values may be null, strings, numbers, booleans, Timestamps, arrays and plain maps; a Date
 * is stored as a Timestamp. Anything else (undefined, a class instance) is refused when staged.
 */
export interface Tx extends DocumentReader {
  /** Stages a write that replaces the whole document. */
  set(ref: DocRef, data: DocumentData): void;
  /** Stages a write of a new document; the unit of work fails if it already exists. */
  create(ref: DocRef, data: DocumentData): void;
  /**
   * Stages a write that replaces the given top-level fields and keeps the others (a nested map is
   * replaced whole). The unit of work fails if the document doesn't exist.
   */
  update(ref: DocRef, fields: DocumentData): void;
  /** Stages a delete. Deleting a document that doesn't exist is a no-op. */
  delete(ref: DocRef): void;
  /**
   * Queues a side effect for after the commit. Only the committed attempt's callbacks run, once,
   * in order, before `run` resolves.
   */
  afterCommit(callback: AfterCommit): void;
}

export type AfterCommit = () => void | Promise<void>;

/**
 * The only transaction primitive, with no separate batch API: a unit of work that reads nothing
 * is an atomic batch. Rules for callers:
 * - Repository writes require a Tx; repository reads take an optional one.
 * - A service method that may join a larger operation accepts an optional `tx`, so features stay
 *   atomic together without touching each other's repositories. Never call `run` inside `work`:
 *   it would be a separate transaction (this is not detected).
 * - `work` may run up to 5 times on contention, so it must have no effects outside the Tx. Read
 *   `now` once, before `run`, and make no provider calls (Stripe, OneSignal, Genkit) inside it. A
 *   side effect goes in `afterCommit`; one that must not be lost goes in the outbox (issue 03).
 * - Firestore limits: 10 MiB per commit (index entries count), 270 s per transaction with a
 *   60 s idle timeout, and a 20 s lock deadline.
 */
export interface UnitOfWork {
  run<T>(work: (tx: Tx) => Promise<T>): Promise<T>;
}

/** What every UnitOfWork backend needs: one uowId per `run`, and a logger for afterCommit failures. */
export interface UnitOfWorkDeps {
  readonly ids: IdGenerator;
  readonly logger: Logger;
}
