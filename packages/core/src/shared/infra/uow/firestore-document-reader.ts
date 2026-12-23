import type { Firestore } from 'firebase-admin/firestore';
import type { DocRef, DocumentData, DocumentReader } from './unit-of-work';

/** Reads straight from Firestore, outside any transaction. */
export class FirestoreDocumentReader implements DocumentReader {
  constructor(private readonly db: Firestore) {}

  async get(ref: DocRef): Promise<DocumentData | undefined> {
    return (await this.db.doc(ref).get()).data();
  }
}
