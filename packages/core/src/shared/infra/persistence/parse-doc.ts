import type { z } from 'zod';
import type { DocumentData } from '../uow';

/** One field of a stored document that doesn't match its schema. */
export interface CorruptField {
  /** Dotted path of the field, e.g. `tiers.senior.evaluationFee`; empty for the document itself. */
  readonly path: string;
  readonly message: string;
}

/**
 * A stored document doesn't match its collection's schema (ADR-0006). Not a DomainError: it is a
 * fault in the data, so `action()` reports it as `internal`.
 */
export class CorruptDocumentError extends Error {
  constructor(
    readonly collection: string,
    readonly id: string,
    readonly issues: readonly CorruptField[],
  ) {
    super(
      `Corrupt document ${collection}/${id}: ${issues.map((i) => `${i.path || '(document)'} ${i.message}`).join('; ')}`,
    );
    this.name = 'CorruptDocumentError';
  }
}

/** Parses a stored document with its schema, or throws CorruptDocumentError listing every mismatch. */
export function parseDoc<T>(
  collection: string,
  id: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  data: DocumentData,
): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw new CorruptDocumentError(
    collection,
    id,
    result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  );
}
