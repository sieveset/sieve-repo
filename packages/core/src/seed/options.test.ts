import { describe, expect, it } from 'vitest';
import type { Config } from '../shared/infra/config';
import { testConfig } from '../test-support/test-config';
import { parseSeedOptions, SeedRefusedError } from './index';

const PASSWORD = 'a-private-password';

function config(projectId: string, sieveEnv: Config['sieveEnv'] = 'dev'): Config {
  return testConfig({ projectId, sieveEnv });
}

function refusalFrom(projectId: string, env: Record<string, string>): SeedRefusedError {
  try {
    parseSeedOptions(config(projectId), env);
  } catch (error) {
    if (error instanceof SeedRefusedError) return error;
    throw error;
  }
  throw new Error('expected parseSeedOptions to throw a SeedRefusedError');
}

describe('parseSeedOptions', () => {
  describe('project', () => {
    it.each(['demo-sieve', 'sieve-dev'])('allows %s', (projectId) => {
      expect(() => parseSeedOptions(config(projectId), { SEED_PASSWORD: PASSWORD })).not.toThrow();
    });

    it.each([
      ['sieve-solutions', 'dev'],
      ['sieve-prod', 'prod'],
      ['someone-elses-project', 'dev'],
    ] as const)('refuses %s', (projectId, sieveEnv) => {
      expect(() =>
        parseSeedOptions(config(projectId, sieveEnv), { SEED_PASSWORD: PASSWORD }),
      ).toThrow(SeedRefusedError);
    });
  });

  describe('password', () => {
    it('defaults to the documented password on the emulators', () => {
      expect(parseSeedOptions(config('demo-sieve'), {})).toMatchObject({
        password: 'sieve-emulator',
        passwordSource: 'documented-default',
      });
    });

    it.each(['demo-sieve', 'sieve-dev'])('takes SEED_PASSWORD on %s', (projectId) => {
      expect(parseSeedOptions(config(projectId), { SEED_PASSWORD: PASSWORD })).toMatchObject({
        password: PASSWORD,
        passwordSource: 'SEED_PASSWORD',
      });
    });

    it('is required on sieve-dev', () => {
      expect(refusalFrom('sieve-dev', {}).message).toContain('SEED_PASSWORD');
    });

    it('accepts 12 characters', () => {
      expect(
        parseSeedOptions(config('sieve-dev'), { SEED_PASSWORD: 'twelve-chars' }).password,
      ).toBe('twelve-chars');
    });

    it.each(['demo-sieve', 'sieve-dev'])(
      'refuses fewer than 12 characters on %s, without echoing it',
      (projectId) => {
        const { message } = refusalFrom(projectId, { SEED_PASSWORD: 'eleven-char' });

        expect(message).toContain('SEED_PASSWORD');
        expect(message).not.toContain('eleven-char');
      },
    );

    it('refuses the documented password on sieve-dev, without echoing it', () => {
      const { message } = refusalFrom('sieve-dev', { SEED_PASSWORD: 'sieve-emulator' });

      expect(message).toContain('SEED_PASSWORD');
      expect(message).not.toContain('sieve-emulator');
    });
  });

  describe('email addresses', () => {
    it('default to a domain that never delivers', () => {
      expect(parseSeedOptions(config('demo-sieve'), {}).emailFor('seed-admin')).toBe(
        'seed-admin@sieve.test',
      );
    });

    it('follow SEED_EMAIL_TEMPLATE, in lowercase as Firebase stores them', () => {
      const { emailFor } = parseSeedOptions(config('demo-sieve'), {
        SEED_EMAIL_TEMPLATE: 'Dev+{id}@Example.com',
      });

      expect(emailFor('seed-reviewer-1')).toBe('dev+seed-reviewer-1@example.com');
    });

    it.each([
      ['has no {id}', 'dev@example.com'],
      ["doesn't make an email address", '{id}'],
    ])('are refused when the template %s', (_label, template) => {
      expect(refusalFrom('demo-sieve', { SEED_EMAIL_TEMPLATE: template }).message).toContain(
        'SEED_EMAIL_TEMPLATE',
      );
    });
  });
});
