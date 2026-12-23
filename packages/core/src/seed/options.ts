import { z } from 'zod';
import { DEV_PROJECT_ID, EMULATOR_PROJECT_ID, type Config } from '../shared/infra/config';

/** The only projects the seed may write to. Others that count as dev, like sieve-solutions, are not. */
const SEEDABLE_PROJECTS: readonly string[] = [EMULATOR_PROJECT_ID, DEV_PROJECT_ID];

/** The emulators' default password. It's in the README, so a real project refuses it. */
const DOCUMENTED_PASSWORD = 'sieve-emulator';
const MIN_PASSWORD_LENGTH = 12;

/** `.test` is a reserved domain: these addresses never deliver. */
const DEFAULT_EMAIL_TEMPLATE = '{id}@sieve.test';

export type Env = Readonly<Record<string, string | undefined>>;

export type SeedPasswordSource = 'SEED_PASSWORD' | 'documented-default';

interface PasswordOptions {
  /** Never log it or put it in an error. */
  readonly password: string;
  readonly passwordSource: SeedPasswordSource;
}

export interface SeedOptions extends PasswordOptions {
  /** A seeded user's email address, in lowercase, as Firebase stores it. */
  readonly emailFor: (uid: string) => string;
}

/** The seed refuses to start. Nothing has been written. */
export class SeedRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SeedRefusedError';
  }
}

/** The seed's own options. SeedRefusedError for a project it may not write to, or a bad variable. */
export function parseSeedOptions(config: Config, env: Env): SeedOptions {
  const { projectId } = config.firebase;
  if (!SEEDABLE_PROJECTS.includes(projectId)) {
    throw new SeedRefusedError(
      `The seed never runs on "${projectId}", only on ${SEEDABLE_PROJECTS.join(' and ')}`,
    );
  }
  return {
    ...parsePassword(projectId, env['SEED_PASSWORD']),
    emailFor: parseEmailTemplate(env['SEED_EMAIL_TEMPLATE'] ?? DEFAULT_EMAIL_TEMPLATE),
  };
}

function parsePassword(projectId: string, password: string | undefined): PasswordOptions {
  const onEmulators = projectId === EMULATOR_PROJECT_ID;
  if (password === undefined) {
    if (onEmulators) {
      return { password: DOCUMENTED_PASSWORD, passwordSource: 'documented-default' };
    }
    throw new SeedRefusedError(`SEED_PASSWORD is required on ${projectId}`);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new SeedRefusedError(
      `SEED_PASSWORD must have at least ${String(MIN_PASSWORD_LENGTH)} characters`,
    );
  }
  if (!onEmulators && password === DOCUMENTED_PASSWORD) {
    throw new SeedRefusedError(
      `SEED_PASSWORD on ${projectId} must not be the emulators' documented password`,
    );
  }
  return { password, passwordSource: 'SEED_PASSWORD' };
}

function parseEmailTemplate(template: string): SeedOptions['emailFor'] {
  const emailFor = (uid: string): string => template.replaceAll('{id}', uid).toLowerCase();
  if (!template.includes('{id}') || !z.string().email().safeParse(emailFor('seed-user')).success) {
    throw new SeedRefusedError(
      `SEED_EMAIL_TEMPLATE must be an email address containing {id}, like ${DEFAULT_EMAIL_TEMPLATE}`,
    );
  }
  return emailFor;
}
