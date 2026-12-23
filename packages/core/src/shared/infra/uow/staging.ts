// The staging core both UnitOfWork backends share: the write buffer, the two staged-write rules,
// the afterCommit queue and the document-data copy. Only the backend that reads and applies the
// writes differs. Internal to the unit of work: not exported from the package.
import { Timestamp } from 'firebase-admin/firestore';
import type { Logger } from '../logger';
import { DuplicateStagedWriteError, ReadAfterStagedWriteError, TxClosedError } from './errors';
import type { AfterCommit, DocRef, DocumentData, Tx } from './unit-of-work';

export type StagedWrite =
  | {
      readonly kind: 'set' | 'create' | 'update';
      readonly ref: DocRef;
      /** The whole document, or for `update` the fields to replace. */
      readonly data: DocumentData;
    }
  | { readonly kind: 'delete'; readonly ref: DocRef };

export type ReadDocument = (ref: DocRef) => Promise<DocumentData | undefined>;

export interface CompletedAttempt<T> {
  readonly result: T;
  /** For the backend to apply (applyWrites), in staging order. */
  readonly writes: readonly StagedWrite[];
  /** For runAfterCommit, once the writes are committed. */
  readonly callbacks: readonly AfterCommit[];
}

/** How a backend applies each kind of staged write. */
export interface WriteApplier {
  set(ref: DocRef, data: DocumentData): void;
  create(ref: DocRef, data: DocumentData): void;
  update(ref: DocRef, fields: DocumentData): void;
  delete(ref: DocRef): void;
}

/**
 * Runs one attempt of `work` on a fresh Tx whose reads go straight to `read` and whose writes are
 * buffered, then closes the Tx whatever the outcome.
 */
export async function runAttempt<T>(
  read: ReadDocument,
  work: (tx: Tx) => Promise<T>,
): Promise<CompletedAttempt<T>> {
  const tx = new StagedTx(read);
  try {
    const result = await work(tx);
    return { result, ...tx.staged() };
  } finally {
    tx.close();
  }
}

/** Hands each staged write, in order, to the backend's applier. */
export function applyWrites(writes: readonly StagedWrite[], applier: WriteApplier): void {
  for (const write of writes) {
    if (write.kind === 'delete') applier.delete(write.ref);
    else applier[write.kind](write.ref, write.data);
  }
}

class StagedTx implements Tx {
  private readonly writes = new Map<DocRef, StagedWrite>();
  private readonly callbacks: AfterCommit[] = [];
  private closed = false;

  constructor(private readonly read: ReadDocument) {}

  get(ref: DocRef): Promise<DocumentData | undefined> {
    if (this.closed) return Promise.reject(new TxClosedError());
    if (this.writes.has(ref)) return Promise.reject(new ReadAfterStagedWriteError(ref));
    return this.read(ref);
  }

  set(ref: DocRef, data: DocumentData): void {
    this.stage({ kind: 'set', ref, data: copyData(data) });
  }

  create(ref: DocRef, data: DocumentData): void {
    this.stage({ kind: 'create', ref, data: copyData(data) });
  }

  update(ref: DocRef, fields: DocumentData): void {
    const names = Object.keys(fields);
    if (names.length === 0) throw new TypeError('update needs at least one field');
    const dotted = names.find((field) => field.includes('.'));
    if (dotted !== undefined) {
      throw new TypeError(`update takes top-level fields, not field paths (field "${dotted}")`);
    }
    this.stage({ kind: 'update', ref, data: copyData(fields) });
  }

  delete(ref: DocRef): void {
    this.stage({ kind: 'delete', ref });
  }

  afterCommit(callback: AfterCommit): void {
    this.assertOpen();
    this.callbacks.push(callback);
  }

  staged(): Omit<CompletedAttempt<never>, 'result'> {
    return { writes: [...this.writes.values()], callbacks: this.callbacks };
  }

  close(): void {
    this.closed = true;
  }

  private stage(write: StagedWrite): void {
    this.assertOpen();
    if (this.writes.has(write.ref)) throw new DuplicateStagedWriteError(write.ref);
    this.writes.set(write.ref, write);
  }

  private assertOpen(): void {
    if (this.closed) throw new TxClosedError();
  }
}

/**
 * A deep copy of document data, so a caller mutating its object after staging (or after a fake
 * read) can't change what is committed. It accepts what the Admin SDK stores and reads back the
 * same way: null, strings, numbers, booleans, Timestamps (immutable, kept as is), arrays and
 * plain maps. A Date becomes a Timestamp, as Firestore reads it back. Anything else, such as
 * undefined or a class instance a mapper forgot to convert, throws a TypeError naming its field.
 */
export function copyData(data: DocumentData): DocumentData {
  return copyValue(data, []) as DocumentData;
}

function copyValue(value: unknown, path: readonly string[]): unknown {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value instanceof Timestamp
  ) {
    return value;
  }
  if (value instanceof Date) return Timestamp.fromDate(value);
  if (Array.isArray(value)) {
    return value.map((item, index) => copyValue(item, [...path, String(index)]));
  }
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, field]) => [key, copyValue(field, [...path, key])]),
    );
  }
  throw new TypeError(`Firestore can't store ${describe(value)} (field "${path.join('.')}")`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function describe(value: unknown): string {
  if (typeof value !== 'object' || value === null) return typeof value;
  const name = (value as { constructor?: { name?: unknown } }).constructor?.name;
  return typeof name === 'string' ? `a ${name}` : 'this object';
}

/**
 * Runs the committed attempt's callbacks one after another. The business change is already
 * committed, so a failing callback is logged (with the logger's uowId) and the rest still run.
 */
export async function runAfterCommit(
  callbacks: readonly AfterCommit[],
  logger: Logger,
): Promise<void> {
  for (const callback of callbacks) {
    try {
      await callback();
    } catch (error) {
      logger.error('afterCommit callback failed', { error });
    }
  }
}
