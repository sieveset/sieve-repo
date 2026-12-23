import { DocumentAlreadyExistsError, DocumentNotFoundError } from '../shared/infra/uow/errors';
import { errorCode, GrpcStatus } from '../shared/infra/uow/grpc-status';
import {
  applyWrites,
  copyData,
  runAfterCommit,
  runAttempt,
  type CompletedAttempt,
  type StagedWrite,
} from '../shared/infra/uow/staging';
import type {
  DocRef,
  DocumentData,
  DocumentReader,
  Tx,
  UnitOfWork,
  UnitOfWorkDeps,
} from '../shared/infra/uow/unit-of-work';
import type { Backend } from './unit-of-work.contract';

/** The Firestore SDK's DEFAULT_MAX_TRANSACTION_ATTEMPTS. */
const MAX_ATTEMPTS = 5;

/** The statuses after which the Firestore SDK reruns the attempt (its isRetryableTransactionError). */
const RETRYABLE_CODES: ReadonlySet<unknown> = new Set([
  GrpcStatus.ABORTED,
  GrpcStatus.CANCELLED,
  GrpcStatus.UNKNOWN,
  GrpcStatus.DEADLINE_EXCEEDED,
  GrpcStatus.INTERNAL,
  GrpcStatus.UNAVAILABLE,
  GrpcStatus.UNAUTHENTICATED,
  GrpcStatus.RESOURCE_EXHAUSTED,
]);

/** Like the SDK, this reads `code` from anything thrown, not only from an Error. */
function isRetryable(error: unknown): boolean {
  const code = errorCode(error);
  if (RETRYABLE_CODES.has(code)) return true;
  if (code !== GrpcStatus.INVALID_ARGUMENT) return false;
  const message = (error as { message?: unknown }).message;
  return typeof message === 'string' && message.includes('transaction has expired');
}

/**
 * An in-memory UnitOfWork with the same staging rules as Firestore's (see the contract suite). It is
 * also the DocumentReader over its own documents.
 */
export class FakeUnitOfWork implements UnitOfWork, DocumentReader {
  private readonly documents = new Map<DocRef, DocumentData>();

  constructor(private readonly deps: UnitOfWorkDeps) {}

  async run<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    const logger = this.deps.logger.child({ uowId: this.deps.ids.next() });
    for (let attempt = 1; ; attempt++) {
      let completed: CompletedAttempt<T>;
      try {
        completed = await runAttempt((ref) => Promise.resolve(this.peek(ref)), work);
      } catch (error) {
        if (attempt < MAX_ATTEMPTS && isRetryable(error)) continue;
        throw error;
      }
      const { result, writes, callbacks } = completed;
      this.commit(writes);
      await runAfterCommit(callbacks, logger);
      return result;
    }
  }

  get(ref: DocRef): Promise<DocumentData | undefined> {
    return Promise.resolve(this.peek(ref));
  }

  /** Puts a document in place for a test, outside any unit of work (replacing one already there). */
  seed(ref: DocRef, data: DocumentData): void {
    this.documents.set(ref, copyData(data));
  }

  /** A copy of a stored document for a test to inspect, or undefined when there is none. */
  peek(ref: DocRef): DocumentData | undefined {
    const data = this.documents.get(ref);
    return data === undefined ? undefined : copyData(data);
  }

  /** All or nothing, like a Firestore commit: every write is checked before any is applied. */
  private commit(writes: readonly StagedWrite[]): void {
    for (const write of writes) {
      if (write.kind === 'create' && this.documents.has(write.ref)) {
        throw new DocumentAlreadyExistsError(`${write.ref} already exists`);
      }
      if (write.kind === 'update' && !this.documents.has(write.ref)) {
        throw new DocumentNotFoundError(`${write.ref} does not exist`);
      }
    }
    applyWrites(writes, {
      set: (ref, data) => this.documents.set(ref, data),
      create: (ref, data) => this.documents.set(ref, data),
      update: (ref, fields) => this.documents.set(ref, { ...this.documents.get(ref), ...fields }),
      delete: (ref) => this.documents.delete(ref),
    });
  }
}

/** The in-memory backend: one fake serves as both the unit of work and the reader. */
export function fakeBackend(deps: UnitOfWorkDeps): Backend & { readonly uow: FakeUnitOfWork } {
  const fake = new FakeUnitOfWork(deps);
  return { uow: fake, reader: fake };
}
