import { isDeepStrictEqual } from 'node:util';
import type { DocRef, DocumentReader, Tx, UnitOfWork } from '../shared/infra/uow';
import type { SeedChange } from './report';

export interface SeedDocumentsDeps {
  readonly uow: UnitOfWork;
  readonly reader: DocumentReader;
}

/**
 * Resets the documents at `refs`, which `write` stages whole. What was stored is compared as raw
 * data, never parsed, so a corrupt document is repaired like any other.
 */
export async function resetDocuments(
  { uow, reader }: SeedDocumentsDeps,
  refs: readonly DocRef[],
  write: (tx: Tx) => void,
): Promise<SeedChange[]> {
  const before = await uow.run(async (tx) => {
    const stored = await Promise.all(refs.map((ref) => tx.get(ref)));
    write(tx);
    return stored;
  });
  const after = await Promise.all(refs.map((ref) => reader.get(ref)));
  return refs.map((ref, index) => {
    if (before[index] === undefined) return { record: ref, outcome: 'created' };
    const same = isDeepStrictEqual(before[index], after[index]);
    return { record: ref, outcome: same ? 'unchanged' : 'repaired' };
  });
}
