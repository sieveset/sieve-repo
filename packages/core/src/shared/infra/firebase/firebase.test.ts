import { describe, expect, it } from 'vitest';
import { parseConfig } from '../config';
import { firebaseInitPlan } from './firebase';

const KEY = JSON.stringify({
  project_id: 'sieve-dev',
  client_email: 'deploy@sieve-dev.iam.gserviceaccount.com',
  private_key: 'pk',
});

describe('firebaseInitPlan', () => {
  it('uses Application Default Credentials when no key is set', () => {
    const config = parseConfig({ SIEVE_ENV: 'dev', FIREBASE_PROJECT_ID: 'sieve-dev' });

    expect(firebaseInitPlan(config)).toEqual({
      credential: 'application-default',
      projectId: 'sieve-dev',
    });
  });

  it('uses the service-account key when one is set', () => {
    const config = parseConfig({
      SIEVE_ENV: 'dev',
      FIREBASE_PROJECT_ID: 'sieve-dev',
      FIREBASE_SERVICE_ACCOUNT_KEY: KEY,
    });

    expect(firebaseInitPlan(config)).toEqual({
      credential: 'service-account',
      projectId: 'sieve-dev',
      serviceAccount: {
        projectId: 'sieve-dev',
        clientEmail: 'deploy@sieve-dev.iam.gserviceaccount.com',
        privateKey: 'pk',
      },
    });
  });

  it('uses the emulators, even when a key is set', () => {
    const config = parseConfig({
      SIEVE_ENV: 'dev',
      FIREBASE_PROJECT_ID: 'demo-sieve',
      FIREBASE_SERVICE_ACCOUNT_KEY: JSON.stringify({
        project_id: 'demo-sieve',
        client_email: 'deploy@demo-sieve.iam.gserviceaccount.com',
        private_key: 'pk',
      }),
      FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
      FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
      FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:9199',
    });

    expect(firebaseInitPlan(config)).toEqual({ credential: 'emulator', projectId: 'demo-sieve' });
  });
});
