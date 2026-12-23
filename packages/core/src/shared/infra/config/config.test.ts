import { describe, expect, it } from 'vitest';
import { ConfigError, parseConfig } from './config';

const EMULATORS = {
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:9199',
};

/** What prod needs to send Notifications, which it must. */
const ONESIGNAL = {
  NOTIFIER: 'onesignal',
  ONESIGNAL_APP_ID: 'app-1',
  ONESIGNAL_API_KEY: 'os_v2_app_secret',
  APP_URL: 'https://app.sieve.test',
};

/** Prod refuses to start without a OneSignal notifier; dev needs nothing. */
function notifierFor(sieveEnv: string): Record<string, string> {
  return sieveEnv === 'prod' ? ONESIGNAL : {};
}

const PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\nMIIfake\n-----END PRIVATE KEY-----\n';

function serviceAccountKey(projectId: string): string {
  return JSON.stringify({
    type: 'service_account',
    project_id: projectId,
    client_email: `deploy@${projectId}.iam.gserviceaccount.com`,
    private_key: PRIVATE_KEY,
  });
}

function configErrorFrom(env: Record<string, string>): ConfigError {
  try {
    parseConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error('expected parseConfig to throw a ConfigError');
}

describe('parseConfig', () => {
  it('reads the environment and Firebase project from plain variables', () => {
    const config = parseConfig({ SIEVE_ENV: 'dev', FIREBASE_PROJECT_ID: 'sieve-dev' });

    expect(config.sieveEnv).toBe('dev');
    expect(config.firebase.projectId).toBe('sieve-dev');
  });

  it('fails fast listing every missing or invalid variable at once', () => {
    const error = configErrorFrom({ SIEVE_ENV: 'staging' });

    expect(error.issues.map((i) => i.variable)).toEqual(['SIEVE_ENV', 'FIREBASE_PROJECT_ID']);
    expect(error.message).toContain('SIEVE_ENV');
    expect(error.message).toContain('FIREBASE_PROJECT_ID');
  });

  describe('service-account key', () => {
    it('reads the credentials from the JSON key', () => {
      const config = parseConfig({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sieve-dev',
        FIREBASE_SERVICE_ACCOUNT_KEY: serviceAccountKey('sieve-dev'),
      });

      expect(config.firebase.serviceAccount).toEqual({
        projectId: 'sieve-dev',
        clientEmail: 'deploy@sieve-dev.iam.gserviceaccount.com',
        privateKey: PRIVATE_KEY,
      });
    });

    it.each([
      ['malformed JSON', '{"project_id": "sieve-dev", "private_key": "-----BEGIN'],
      [
        'JSON missing the private key',
        JSON.stringify({ project_id: 'sieve-dev', client_email: 'x@y.z' }),
      ],
    ])('refuses %s without echoing the secret', (_label, key) => {
      const error = configErrorFrom({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sieve-dev',
        FIREBASE_SERVICE_ACCOUNT_KEY: key,
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['FIREBASE_SERVICE_ACCOUNT_KEY']);
      expect(error.message).not.toContain('BEGIN');
    });
  });

  describe('environment identity', () => {
    it.each([
      ['dev', 'sieve-dev'],
      ['dev', 'sieve-solutions'],
      ['prod', 'sieve-prod'],
    ])('accepts SIEVE_ENV=%s with project %s', (sieveEnv, projectId) => {
      expect(
        parseConfig({
          SIEVE_ENV: sieveEnv,
          FIREBASE_PROJECT_ID: projectId,
          ...notifierFor(sieveEnv),
        }).firebase.projectId,
      ).toBe(projectId);
    });

    it.each([
      ['dev', 'sieve-prod'],
      ['prod', 'sieve-dev'],
      ['prod', 'demo-sieve'],
      ['prod', 'sieve-solutions'],
      ['dev', 'someone-elses-project'],
    ])('refuses SIEVE_ENV=%s with project %s', (sieveEnv, projectId) => {
      const error = configErrorFrom({
        SIEVE_ENV: sieveEnv,
        FIREBASE_PROJECT_ID: projectId,
        ...notifierFor(sieveEnv),
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['FIREBASE_PROJECT_ID']);
    });

    it.each([
      ['dev', 'sieve-dev', 'sk_test_abc'],
      ['prod', 'sieve-prod', 'sk_live_abc'],
    ])('accepts SIEVE_ENV=%s (project %s) with Stripe key %s', (sieveEnv, projectId, key) => {
      const config = parseConfig({
        SIEVE_ENV: sieveEnv,
        FIREBASE_PROJECT_ID: projectId,
        STRIPE_SECRET_KEY: key,
        ...notifierFor(sieveEnv),
      });

      expect(config.stripe.secretKey).toBe(key);
    });

    it.each([
      ['dev', 'sieve-dev', 'sk_live_abc'],
      ['prod', 'sieve-prod', 'sk_test_abc'],
    ])('refuses SIEVE_ENV=%s (project %s) with Stripe key %s', (sieveEnv, projectId, key) => {
      const error = configErrorFrom({
        SIEVE_ENV: sieveEnv,
        FIREBASE_PROJECT_ID: projectId,
        STRIPE_SECRET_KEY: key,
        ...notifierFor(sieveEnv),
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['STRIPE_SECRET_KEY']);
      expect(error.message).not.toContain('_abc');
    });

    it('refuses a service-account key for another project', () => {
      const error = configErrorFrom({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sieve-dev',
        FIREBASE_SERVICE_ACCOUNT_KEY: serviceAccountKey('sieve-prod'),
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['FIREBASE_SERVICE_ACCOUNT_KEY']);
    });

    it('needs no Stripe key', () => {
      expect(
        parseConfig({ SIEVE_ENV: 'dev', FIREBASE_PROJECT_ID: 'sieve-dev' }).stripe.secretKey,
      ).toBeUndefined();
    });
  });

  // All or nothing, and only with demo-sieve: a half-emulated setup would send Auth or Storage calls
  // to a real project while Firestore writes go to the emulator.
  describe('emulators', () => {
    it('records all three emulators in dev with the demo-sieve project', () => {
      const config = parseConfig({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'demo-sieve',
        ...EMULATORS,
      });

      expect(config.firebase.emulators).toEqual({
        firestoreHost: '127.0.0.1:8080',
        authHost: '127.0.0.1:9099',
        storageHost: '127.0.0.1:9199',
      });
    });

    it('records no emulators against a real project', () => {
      expect(
        parseConfig({ SIEVE_ENV: 'dev', FIREBASE_PROJECT_ID: 'sieve-dev' }).firebase.emulators,
      ).toBeUndefined();
    });

    it('refuses a partial set, naming the missing hosts', () => {
      const error = configErrorFrom({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'demo-sieve',
        FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
      });

      expect(error.issues.map((i) => i.variable)).toEqual([
        'FIREBASE_AUTH_EMULATOR_HOST',
        'FIREBASE_STORAGE_EMULATOR_HOST',
      ]);
    });

    it('refuses the emulators with a real project', () => {
      const error = configErrorFrom({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sieve-dev',
        ...EMULATORS,
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['FIREBASE_PROJECT_ID']);
    });

    it('refuses the demo-sieve project without the emulators', () => {
      const error = configErrorFrom({ SIEVE_ENV: 'dev', FIREBASE_PROJECT_ID: 'demo-sieve' });

      expect(error.issues.map((i) => i.variable)).toEqual(['FIREBASE_PROJECT_ID']);
    });

    it('refuses any emulator host in prod', () => {
      const error = configErrorFrom({
        SIEVE_ENV: 'prod',
        FIREBASE_PROJECT_ID: 'sieve-prod',
        ...ONESIGNAL,
        FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['FIREBASE_AUTH_EMULATOR_HOST']);
    });
  });

  describe('notifier', () => {
    it('logs Notifications in dev by default, linking to the local app', () => {
      const config = parseConfig({ SIEVE_ENV: 'dev', FIREBASE_PROJECT_ID: 'sieve-dev' });

      expect(config.notifier).toEqual({ kind: 'log', appUrl: 'http://localhost:9002' });
    });

    it.each([
      ['dev', 'sieve-dev'],
      ['prod', 'sieve-prod'],
    ])('sends through OneSignal in %s on %s', (sieveEnv, projectId) => {
      const config = parseConfig({
        SIEVE_ENV: sieveEnv,
        FIREBASE_PROJECT_ID: projectId,
        ...ONESIGNAL,
        APP_URL: 'https://app.sieve.test/',
      });

      expect(config.notifier).toEqual({
        kind: 'onesignal',
        appId: 'app-1',
        apiKey: 'os_v2_app_secret',
        appUrl: 'https://app.sieve.test',
      });
    });

    it.each([
      ['the emulators', { FIREBASE_PROJECT_ID: 'demo-sieve', ...EMULATORS }],
      ['sieve-solutions, whose Auth holds real users', { FIREBASE_PROJECT_ID: 'sieve-solutions' }],
    ])('never sends real email from %s', (_label, env) => {
      const error = configErrorFrom({ SIEVE_ENV: 'dev', ...env, ...ONESIGNAL });

      expect(error.issues.map((i) => i.variable)).toEqual(['NOTIFIER']);
    });

    it.each([
      ['unset', {}],
      ['log', { NOTIFIER: 'log' }],
    ])('refuses a prod that would not send Notifications (NOTIFIER %s)', (_label, notifier) => {
      const error = configErrorFrom({
        SIEVE_ENV: 'prod',
        FIREBASE_PROJECT_ID: 'sieve-prod',
        ...notifier,
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['NOTIFIER']);
    });

    it('lists every missing OneSignal variable at once', () => {
      const error = configErrorFrom({
        SIEVE_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sieve-dev',
        NOTIFIER: 'onesignal',
      });

      expect(error.issues.map((i) => i.variable)).toEqual([
        'ONESIGNAL_APP_ID',
        'ONESIGNAL_API_KEY',
        'APP_URL',
      ]);
    });

    it.each([
      ['dev', 'sieve-dev', 'app.sieve.test'],
      ['prod', 'sieve-prod', 'http://app.sieve.test'],
    ])('refuses in %s (project %s) the app URL %s', (sieveEnv, projectId, appUrl) => {
      const error = configErrorFrom({
        SIEVE_ENV: sieveEnv,
        FIREBASE_PROJECT_ID: projectId,
        ...ONESIGNAL,
        APP_URL: appUrl,
      });

      expect(error.issues.map((i) => i.variable)).toEqual(['APP_URL']);
    });
  });
});
