import { z } from 'zod';

export const SIEVE_ENVS = ['dev', 'prod'] as const;
export type SieveEnv = (typeof SIEVE_ENVS)[number];

interface EnvironmentRules {
  /** The Firebase projects this environment may talk to. */
  readonly projects: readonly string[];
  readonly stripeKeyPrefix: string;
  readonly allowsEmulator: boolean;
}

/** The shared dev project. */
export const DEV_PROJECT_ID = 'sieve-dev';

/** The production project. */
const PROD_PROJECT_ID = 'sieve-prod';

const NOTIFIERS = ['log', 'onesignal'] as const;

/**
 * The only projects that may send real email. Notifications go to the addresses in the project's
 * Firebase Auth, so the emulators and sieve-solutions (whose Auth holds real users) only log them.
 */
const ONESIGNAL_PROJECTS: readonly string[] = [DEV_PROJECT_ID, PROD_PROJECT_ID];

/** Where links in logged Notifications point when APP_URL isn't set: `npm run dev`. */
const LOCAL_APP_URL = 'http://localhost:9002';

/**
 * The emulators run all together, and only with the `demo-sieve` project. Each Admin SDK service reads
 * its own host variable, so a partial set would send Auth or Storage calls to a real project while
 * Firestore writes go to the emulator. A `demo-` project can't reach real resources at all.
 */
export const EMULATOR_PROJECT_ID = 'demo-sieve';
const EMULATOR_HOST_VARIABLES = [
  'FIRESTORE_EMULATOR_HOST',
  'FIREBASE_AUTH_EMULATOR_HOST',
  'FIREBASE_STORAGE_EMULATOR_HOST',
] as const;

/**
 * The environment identity assertion: startup refuses a project, Stripe key or emulator that doesn't
 * belong to SIEVE_ENV, so a deployment can never touch another environment's data or take live
 * payments in dev. `demo-sieve` is the emulator project. `sieve-solutions` holds only test data
 * (ADR-0002) and counts as dev until the prod cutover.
 */
const ENVIRONMENT_RULES: Readonly<Record<SieveEnv, EnvironmentRules>> = {
  dev: {
    projects: [DEV_PROJECT_ID, EMULATOR_PROJECT_ID, 'sieve-solutions'],
    stripeKeyPrefix: 'sk_test_',
    allowsEmulator: true,
  },
  prod: { projects: [PROD_PROJECT_ID], stripeKeyPrefix: 'sk_live_', allowsEmulator: false },
};

const serviceAccountJsonSchema = z.object({
  project_id: z.string().min(1),
  client_email: z.string().min(1),
  private_key: z.string().min(1),
});

/** The JSON key is a secret: its issues never echo its content. */
const serviceAccountKeySchema = z.string().transform((raw, ctx): ServiceAccount => {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'is not valid JSON' });
    return z.NEVER;
  }
  const key = serviceAccountJsonSchema.safeParse(json);
  if (!key.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'must hold project_id, client_email and private_key',
    });
    return z.NEVER;
  }
  return {
    projectId: key.data.project_id,
    clientEmail: key.data.client_email,
    privateKey: key.data.private_key,
  };
});

const envSchema = z
  .object({
    SIEVE_ENV: z.enum(SIEVE_ENVS),
    FIREBASE_PROJECT_ID: z.string().min(1),
    FIREBASE_SERVICE_ACCOUNT_KEY: serviceAccountKeySchema.optional(),
    FIRESTORE_EMULATOR_HOST: z.string().min(1).optional(),
    FIREBASE_AUTH_EMULATOR_HOST: z.string().min(1).optional(),
    FIREBASE_STORAGE_EMULATOR_HOST: z.string().min(1).optional(),
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    NOTIFIER: z.enum(NOTIFIERS).optional(),
    ONESIGNAL_APP_ID: z.string().min(1).optional(),
    ONESIGNAL_API_KEY: z.string().min(1).optional(),
    APP_URL: z.string().min(1).optional(),
  })
  .superRefine((env, ctx) => {
    const rules = ENVIRONMENT_RULES[env.SIEVE_ENV];
    const emulatorHostsSet = EMULATOR_HOST_VARIABLES.filter((name) => env[name] !== undefined);
    const usesEmulators = emulatorHostsSet.length > 0;
    if (usesEmulators && !rules.allowsEmulator) {
      for (const name of emulatorHostsSet) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [name],
          message: `must not be set in ${env.SIEVE_ENV}`,
        });
      }
    } else if (usesEmulators) {
      for (const name of EMULATOR_HOST_VARIABLES.filter((n) => env[n] === undefined)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [name],
          message:
            'must be set with the other emulator hosts: the emulators run all together or not at all',
        });
      }
    }
    const keyProject = env.FIREBASE_SERVICE_ACCOUNT_KEY?.projectId;
    if (keyProject !== undefined && keyProject !== env.FIREBASE_PROJECT_ID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['FIREBASE_SERVICE_ACCOUNT_KEY'],
        message: `is a key for "${keyProject}", not FIREBASE_PROJECT_ID "${env.FIREBASE_PROJECT_ID}"`,
      });
    }
    if (
      env.STRIPE_SECRET_KEY !== undefined &&
      !env.STRIPE_SECRET_KEY.startsWith(rules.stripeKeyPrefix)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['STRIPE_SECRET_KEY'],
        message: `a ${env.SIEVE_ENV} Stripe secret key must start with ${rules.stripeKeyPrefix}`,
      });
    }
    const projectFitsEnv = rules.projects.includes(env.FIREBASE_PROJECT_ID);
    checkNotifier(env, projectFitsEnv, ctx);
    if (!projectFitsEnv) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['FIREBASE_PROJECT_ID'],
        message: `"${env.FIREBASE_PROJECT_ID}" is not a ${env.SIEVE_ENV} project (expected one of ${rules.projects.join(', ')})`,
      });
    } else if (
      rules.allowsEmulator &&
      usesEmulators !== (env.FIREBASE_PROJECT_ID === EMULATOR_PROJECT_ID)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['FIREBASE_PROJECT_ID'],
        message: usesEmulators
          ? `must be ${EMULATOR_PROJECT_ID} while the emulators are used`
          : `${EMULATOR_PROJECT_ID} is only for the emulators (set ${EMULATOR_HOST_VARIABLES.join(', ')})`,
      });
    }
  });

type ParsedEnv = z.infer<typeof envSchema>;

/**
 * Prod always sends Notifications; dev logs them unless told otherwise, and sends only from the
 * projects in ONESIGNAL_PROJECTS. A project that doesn't fit SIEVE_ENV is already refused.
 */
function checkNotifier(
  env: Omit<ParsedEnv, 'FIREBASE_SERVICE_ACCOUNT_KEY'>,
  projectFitsEnv: boolean,
  ctx: z.RefinementCtx,
): void {
  const issue = (variable: string, message: string) => {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [variable], message });
  };
  if (env.SIEVE_ENV === 'prod' && env.NOTIFIER !== 'onesignal') {
    issue('NOTIFIER', 'must be onesignal in prod, which always sends Notifications');
  }
  if (env.NOTIFIER === 'onesignal') {
    if (projectFitsEnv && !ONESIGNAL_PROJECTS.includes(env.FIREBASE_PROJECT_ID)) {
      issue(
        'NOTIFIER',
        `onesignal sends real email, so only ${ONESIGNAL_PROJECTS.join(' and ')} may use it`,
      );
    }
    for (const name of ['ONESIGNAL_APP_ID', 'ONESIGNAL_API_KEY', 'APP_URL'] as const) {
      if (env[name] === undefined) issue(name, 'is required when NOTIFIER=onesignal');
    }
  }
  if (env.APP_URL !== undefined) {
    const protocols = env.SIEVE_ENV === 'prod' ? ['https:'] : ['https:', 'http:'];
    if (!protocols.includes(protocolOf(env.APP_URL) ?? '')) {
      issue('APP_URL', `must be an absolute ${protocols.join(' or ').replaceAll(':', '')} URL`);
    }
  }
}

function protocolOf(url: string): string | undefined {
  try {
    return new URL(url).protocol;
  } catch {
    return undefined;
  }
}

export interface ServiceAccount {
  readonly projectId: string;
  readonly clientEmail: string;
  readonly privateKey: string;
}

export interface FirebaseEmulators {
  readonly firestoreHost: string;
  readonly authHost: string;
  readonly storageHost: string;
}

export interface Config {
  readonly sieveEnv: SieveEnv;
  readonly firebase: {
    readonly projectId: string;
    readonly serviceAccount?: ServiceAccount;
    /** Set only in emulator mode: all three hosts, with the demo-sieve project. */
    readonly emulators?: FirebaseEmulators;
  };
  readonly stripe: { readonly secretKey?: string };
  readonly notifier: NotifierConfig;
}

/** How Notifications go out. `appUrl` is absolute, without a trailing slash. */
export type NotifierConfig =
  | { readonly kind: 'log'; readonly appUrl: string }
  | {
      readonly kind: 'onesignal';
      readonly appId: string;
      readonly apiKey: string;
      readonly appUrl: string;
    };

export interface ConfigIssue {
  readonly variable: string;
  readonly message: string;
}

/** Startup refuses to run: every missing, invalid or mismatched variable is listed at once. */
export class ConfigError extends Error {
  readonly issues: readonly ConfigIssue[];

  constructor(issues: readonly ConfigIssue[]) {
    super(
      `Invalid configuration:\n${issues.map((i) => `  - ${i.variable}: ${i.message}`).join('\n')}`,
    );
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

/** Parses plain environment variables into the typed Config. Pure: takes the env record. */
export function parseConfig(env: Readonly<Record<string, string | undefined>>): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new ConfigError(
      result.error.issues.map((i) => ({ variable: i.path.join('.'), message: i.message })),
    );
  }
  const parsed = result.data;
  const {
    FIRESTORE_EMULATOR_HOST: firestoreHost,
    FIREBASE_AUTH_EMULATOR_HOST: authHost,
    FIREBASE_STORAGE_EMULATOR_HOST: storageHost,
  } = parsed;
  return {
    sieveEnv: parsed.SIEVE_ENV,
    firebase: {
      projectId: parsed.FIREBASE_PROJECT_ID,
      ...(parsed.FIREBASE_SERVICE_ACCOUNT_KEY && {
        serviceAccount: parsed.FIREBASE_SERVICE_ACCOUNT_KEY,
      }),
      ...(firestoreHost !== undefined &&
        authHost !== undefined &&
        storageHost !== undefined && { emulators: { firestoreHost, authHost, storageHost } }),
    },
    stripe: parsed.STRIPE_SECRET_KEY === undefined ? {} : { secretKey: parsed.STRIPE_SECRET_KEY },
    notifier: notifierConfig(parsed),
  };
}

/** Called only on a valid environment: onesignal comes with its variables. */
function notifierConfig(env: ParsedEnv): NotifierConfig {
  const appUrl = (env.APP_URL ?? LOCAL_APP_URL).replace(/\/+$/, '');
  if (env.NOTIFIER !== 'onesignal') return { kind: 'log', appUrl };
  return {
    kind: 'onesignal',
    appId: env.ONESIGNAL_APP_ID ?? '',
    apiKey: env.ONESIGNAL_API_KEY ?? '',
    appUrl,
  };
}

let cached: Config | undefined;

/** The process-wide Config, parsed from `process.env` on first use. Throws ConfigError on a bad environment. */
export function getConfig(): Config {
  cached ??= parseConfig(process.env);
  return cached;
}
