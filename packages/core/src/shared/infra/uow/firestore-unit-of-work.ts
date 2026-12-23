import type { Firestore } from 'firebase-admin/firestore';
import { DocumentAlreadyExistsError, DocumentNotFoundError } from './errors';
import { errorCode, GrpcStatus } from './grpc-status';
import { applyWrites, runAfterCommit, runAttempt } from './staging';
import type { Tx, UnitOfWork, UnitOfWorkDeps } from './unit-of-work';

export type FirestoreUnitOfWorkDeps = UnitOfWorkDeps & { readonly db: Firestore };

/**
 * A unit of work on db.runTransaction. Reads go to the transaction as they happen; staged writes
 * are applied after `work` returns, so Firestore's reads-before-writes rule always holds.
 */
export class FirestoreUnitOfWork implements UnitOfWork {
  constructor(private readonly deps: FirestoreUnitOfWorkDeps) {}

  async run<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    const { db, ids } = this.deps;
    const logger = this.deps.logger.child({ uowId: ids.next() });
    const { result, callbacks } = await db
      .runTransaction(async (transaction) => {
        const { result, writes, callbacks } = await runAttempt(
          async (ref) => (await transaction.get(db.doc(ref))).data(),
          work,
        );
        applyWrites(writes, {
          set: (ref, data) => transaction.set(db.doc(ref), data),
          create: (ref, data) => transaction.create(db.doc(ref), data),
          update: (ref, fields) => transaction.update(db.doc(ref), fields),
          delete: (ref) => transaction.delete(db.doc(ref)),
        });
        return { result, callbacks };
      })
      .catch((error: unknown) => {
        throw translateCommitError(error);
      });
    await runAfterCommit(callbacks, logger);
    return result;
  }
}

function translateCommitError(error: unknown): unknown {
  if (!(error instanceof Error)) return error;
  switch (errorCode(error)) {
    case GrpcStatus.ALREADY_EXISTS:
      return new DocumentAlreadyExistsError(error.message, { cause: error });
    case GrpcStatus.NOT_FOUND:
      return new DocumentNotFoundError(error.message, { cause: error });
    default:
      return error;
  }
}
