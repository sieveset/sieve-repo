import { applicationDefault, cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getConfig, type Config, type ServiceAccount } from '../config';

export type FirebaseInitPlan =
  /**
   * The emulators (demo-sieve). No credential is passed, so the Admin SDK falls back to Application
   * Default Credentials, which emulated services never use. Each service reads its own
   * *_EMULATOR_HOST variable itself.
   */
  | { readonly credential: 'emulator'; readonly projectId: string }
  /** A host without Application Default Credentials (e.g. Vercel): the JSON key from FIREBASE_SERVICE_ACCOUNT_KEY. */
  | {
      readonly credential: 'service-account';
      readonly projectId: string;
      readonly serviceAccount: ServiceAccount;
    }
  /** A Google Cloud runtime (e.g. Cloud Functions): its own service account, through Application Default Credentials. */
  | { readonly credential: 'application-default'; readonly projectId: string };

/** How the Admin app authenticates, decided from Config alone. */
export function firebaseInitPlan(config: Config): FirebaseInitPlan {
  const { projectId, serviceAccount, emulators } = config.firebase;
  if (emulators !== undefined) return { credential: 'emulator', projectId };
  if (serviceAccount !== undefined) {
    return { credential: 'service-account', projectId, serviceAccount };
  }
  return { credential: 'application-default', projectId };
}

/**
 * Our own named app, never the default one: another initializeApp() in the same process can't
 * hand us an app that skipped the config and environment checks.
 */
const APP_NAME = 'sieve';

function initialize(plan: FirebaseInitPlan): App {
  switch (plan.credential) {
    case 'emulator':
      return initializeApp({ projectId: plan.projectId }, APP_NAME);
    case 'service-account':
      return initializeApp(
        { projectId: plan.projectId, credential: cert(plan.serviceAccount) },
        APP_NAME,
      );
    case 'application-default':
      return initializeApp(
        { projectId: plan.projectId, credential: applicationDefault() },
        APP_NAME,
      );
  }
}

/** The Admin app, initialised lazily, once, from getConfig(). */
export function firebaseApp(): App {
  return (
    getApps().find((app) => app.name === APP_NAME) ?? initialize(firebaseInitPlan(getConfig()))
  );
}

export function firestore(): Firestore {
  return getFirestore(firebaseApp());
}

export function auth(): Auth {
  return getAuth(firebaseApp());
}
