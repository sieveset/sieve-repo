import { randomInt } from 'node:crypto';

/**
 * New document ids. Documents with a natural key (one per user, one per job and reviewer, ...)
 * use that deterministic id instead.
 */
export interface IdGenerator {
  next(): string;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const AUTO_ID_LENGTH = 20;

/** Ids in the shape of Firestore auto-ids: 20 characters from [A-Za-z0-9], uniformly random. */
export class FirestoreAutoIdGenerator implements IdGenerator {
  next(): string {
    let id = '';
    for (let i = 0; i < AUTO_ID_LENGTH; i++) id += ALPHABET.charAt(randomInt(ALPHABET.length));
    return id;
  }
}
