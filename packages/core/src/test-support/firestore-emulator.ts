// The emulators for *.firestore.test.ts files, which run only under `npm run test:emulator`.
import { getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { EMULATOR_PROJECT_ID } from '../shared/infra/config';
import {
  FirestoreDocumentReader,
  FirestoreUnitOfWork,
  type UnitOfWorkDeps,
} from '../shared/infra/uow';
import type { Backend } from './unit-of-work.contract';

/** Its own app name, so these tests never share the production app firebaseApp() initialises. */
const APP_NAME = 'emulator-tests';

/**
 * Read straight from process.env rather than through loadConfig(): these tests set only the
 * emulator host, not the full environment the app's config requires.
 */
function emulatorHost(
  variable:
    'FIRESTORE_EMULATOR_HOST' | 'FIREBASE_AUTH_EMULATOR_HOST' | 'FIREBASE_STORAGE_EMULATOR_HOST',
): string {
  const host = process.env[variable];
  if (host === undefined) {
    throw new Error(`${variable} is not set: run these tests with \`npm run test:emulator\``);
  }
  return host;
}

/** The Admin app for the emulators, under the demo project (no credentials, no real project). */
function emulatorApp(): App {
  return (
    getApps().find((candidate) => candidate.name === APP_NAME) ??
    initializeApp(
      { projectId: EMULATOR_PROJECT_ID, storageBucket: `${EMULATOR_PROJECT_ID}.appspot.com` },
      APP_NAME,
    )
  );
}

export function emulatorFirestore(): Firestore {
  emulatorHost('FIRESTORE_EMULATOR_HOST');
  return getFirestore(emulatorApp());
}

export function emulatorAuth(): Auth {
  emulatorHost('FIREBASE_AUTH_EMULATOR_HOST');
  return getAuth(emulatorApp());
}

/** The demo project's default Storage bucket on the emulator. */
export function emulatorBucket(): ReturnType<ReturnType<typeof getStorage>['bucket']> {
  emulatorHost('FIREBASE_STORAGE_EMULATOR_HOST');
  return getStorage(emulatorApp()).bucket();
}

/** Deletes every document in the emulator's database. */
export async function clearFirestore(): Promise<void> {
  const url = `http://${emulatorHost('FIRESTORE_EMULATOR_HOST')}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/databases/(default)/documents`;
  const response = await fetch(url, { method: 'DELETE' });
  if (!response.ok)
    throw new Error(`clearing the Firestore emulator failed: ${String(response.status)}`);
}

/** Deletes every user in the Auth emulator. */
export async function clearAuth(): Promise<void> {
  const url = `http://${emulatorHost('FIREBASE_AUTH_EMULATOR_HOST')}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/accounts`;
  const response = await fetch(url, { method: 'DELETE' });
  if (!response.ok)
    throw new Error(`clearing the Auth emulator failed: ${String(response.status)}`);
}

/** The Firestore backend on the emulator: a unit of work and a reader over the same database. */
export function firestoreBackend(deps: UnitOfWorkDeps): Backend {
  const db = emulatorFirestore();
  return { uow: new FirestoreUnitOfWork({ db, ...deps }), reader: new FirestoreDocumentReader(db) };
}

/** Signs in with a password, as the browser does, and returns the ID token. */
export async function signInOnEmulator(email: string, password: string): Promise<string> {
  // The emulator accepts any API key.
  const url = `http://${emulatorHost('FIREBASE_AUTH_EMULATOR_HOST')}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (!response.ok)
    throw new Error(`signing in on the Auth emulator failed: ${String(response.status)}`);
  return ((await response.json()) as { idToken: string }).idToken;
}
