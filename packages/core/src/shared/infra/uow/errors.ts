import type { DocRef } from './unit-of-work';

/**
 * Errors from a unit of work: misuse of a Tx, or a staged write Firestore refused at commit.
 * They are not DomainErrors, so a controller reports them as `internal`.
 */
abstract class UnitOfWorkError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** The Tx already holds a write to this document: pass the domain object along instead of re-reading it. */
export class ReadAfterStagedWriteError extends UnitOfWorkError {
  constructor(readonly ref: DocRef) {
    super(`${ref} was read after a write to it was staged in the same Tx`);
  }
}

/** A Tx stages at most one write per document. */
export class DuplicateStagedWriteError extends UnitOfWorkError {
  constructor(readonly ref: DocRef) {
    super(`${ref} already has a write staged in this Tx`);
  }
}

/** The Tx was used after its attempt ended: kept past `run`, or used inside an afterCommit callback. */
export class TxClosedError extends UnitOfWorkError {
  constructor() {
    super('This Tx was used after its attempt ended');
  }
}

/** `create` found the document already there (Firestore's ALREADY_EXISTS). Nothing was committed. */
export class DocumentAlreadyExistsError extends UnitOfWorkError {}

/** `update` found no document to update (Firestore's NOT_FOUND). Nothing was committed. */
export class DocumentNotFoundError extends UnitOfWorkError {}
