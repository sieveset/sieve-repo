import { setTimeout as sleep } from 'node:timers/promises';
import type { Auth } from 'firebase-admin/auth';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createPricingScheduleRepository,
  freezePricing,
  type PanelTier,
  type PricingSchedule,
} from '../features/jobs';
import { checkReviewerEligibility, isVolunteerAgreementActive } from '../features/reviews';
import { toReviewerProfile, UserRepository } from '../features/users';
import { asRoleId, asUserId, instant } from '../shared/domain';
import {
  ForbiddenError,
  mintSession,
  requireAdmin,
  requireRole,
  verifySession,
  type Principal,
} from '../shared/infra/auth';
import { SystemClock } from '../shared/infra/clock';
import type { Config } from '../shared/infra/config';
import { createPlatformSettingsRepository } from '../shared/infra/settings';
import { FakeIdGenerator } from '../test-support/fake-id-generator';
import { FakeLogger } from '../test-support/fake-logger';
import {
  clearAuth,
  clearFirestore,
  emulatorAuth,
  emulatorFirestore,
  firestoreBackend,
  signInOnEmulator,
} from '../test-support/firestore-emulator';
import { jobIn } from '../test-support/job-builders';
import { testConfig } from '../test-support/test-config';
import {
  runSeed,
  SEED_PAID_PRICING_VERSION,
  SEED_PILOT_PRICING_VERSION,
  SeedRefusedError,
  type SeedReport,
} from './index';

const { uow, reader } = firestoreBackend({
  ids: new FakeIdGenerator('uow'),
  logger: new FakeLogger(),
});
const settings = createPlatformSettingsRepository({ reader });
const pricing = createPricingScheduleRepository({ reader });
const users = new UserRepository({ reader });

function seed(
  projectId = 'demo-sieve',
  sieveEnv: Config['sieveEnv'] = 'dev',
  env: Record<string, string> = {},
): Promise<SeedReport> {
  return runSeed({
    config: testConfig({ projectId, sieveEnv }),
    env,
    auth: emulatorAuth(),
    uow,
    reader,
  });
}

/** Signs in as the browser does, and returns the session cookie. */
async function signIn(email: string, password: string): Promise<string> {
  const idToken = await signInOnEmulator(email, password);
  return mintSession({ auth: emulatorAuth(), clock: new SystemClock() }, idToken);
}

function principal(cookie: string): Promise<Principal | null> {
  return verifySession({ auth: emulatorAuth(), loadRoles: (uid) => users.loadRoles(uid) }, cookie);
}

interface Stored {
  readonly documents: Readonly<Record<string, unknown>>;
  readonly accounts: Readonly<Record<string, unknown>>;
}

/** Every Firestore document and Auth account, as stored. */
async function everythingStored(): Promise<Stored> {
  const collections = await emulatorFirestore().listCollections();
  const snapshots = await Promise.all(collections.map((collection) => collection.get()));
  const { users } = await emulatorAuth().listUsers();
  return {
    documents: Object.fromEntries(
      snapshots.flatMap(({ docs }) => docs.map((doc) => [doc.ref.path, doc.data()])),
    ),
    accounts: Object.fromEntries(users.map((user) => [user.uid, user.toJSON()])),
  };
}

beforeEach(async () => {
  await Promise.all([clearAuth(), clearFirestore()]);
});

describe('runSeed', () => {
  it.each([
    ['sieve-solutions', 'dev'],
    ['sieve-prod', 'prod'],
  ] as const)('refuses %s, writing nothing', async (projectId, sieveEnv) => {
    const env = { SEED_PASSWORD: 'a-private-password' };

    await expect(seed(projectId, sieveEnv, env)).rejects.toThrow(SeedRefusedError);

    await expect(everythingStored()).resolves.toEqual({ documents: {}, accounts: {} });
  });

  it('publishes platform settings version 2', async () => {
    await seed();

    await expect(settings.getCurrent()).resolves.toMatchObject({
      version: 2,
      minJustificationChars: 40,
      panelAggregation: 'total',
      tieHandling: 'break-by-spread',
    });
  });

  describe('Pricing Schedules', () => {
    // The pilot spec's figures.
    const tiers = {
      standard: {
        evaluationFee: { amountMinor: 99_500, currency: 'USD' },
        reviewerPayout: { amountMinor: 15_500, currency: 'USD' },
      },
      senior: {
        evaluationFee: { amountMinor: 132_000, currency: 'USD' },
        reviewerPayout: { amountMinor: 26_000, currency: 'USD' },
      },
    };

    it('are a paid version 1, and a current version 2 with the pilot Fee Waiver', async () => {
      await seed();

      await expect(pricing.getVersion(SEED_PAID_PRICING_VERSION)).resolves.toMatchObject({
        value: { version: 1, tiers, waiver: null },
      });
      await expect(pricing.getCurrent()).resolves.toEqual({
        version: 2,
        tiers,
        waiver: { program: 'pilot' },
      });
      expect(SEED_PILOT_PRICING_VERSION).toBe(2);
    });

    // Publishing creates version current + 1, which must be free.
    it('leave the version after the current one free', async () => {
      await seed();

      const { size } = await emulatorFirestore().collection('pricingScheduleVersions').get();
      await expect(pricing.getCurrentVersion()).resolves.toBe(size);
    });
  });

  it('changes nothing on a second run, and keeps sessions alive', async () => {
    await seed();
    const cookie = await signIn('seed-admin@sieve.test', 'sieve-emulator');
    const before = await everythingStored();
    await sleep(1100); // Firebase compares sign-in and revocation times in whole seconds.

    const { changes } = await seed();

    await expect(everythingStored()).resolves.toEqual(before);
    await expect(principal(cookie)).resolves.toMatchObject({ uid: 'seed-admin' });
    expect(changes).not.toEqual([]);
    expect(changes.filter(({ outcome }) => outcome !== 'unchanged')).toEqual([]);
  });

  describe('when versions are already published', () => {
    const byAnAdmin = { publishedAt: instant(1_764_712_800_000), publishedBy: asUserId('ada') };

    async function publish(schedule: PricingSchedule): Promise<void> {
      await uow.run((tx) => {
        pricing.createVersion(tx, schedule, byAnAdmin);
        pricing.setCurrent(tx, schedule.version);
        return Promise.resolve();
      });
    }

    async function seededVersion(version: number): Promise<PricingSchedule> {
      const published = await pricing.getVersion(version);
      if (published === undefined) throw new Error(`version ${String(version)} is missing`);
      return published.value;
    }

    it('keeps a newer version current', async () => {
      await seed();
      await publish({ ...(await seededVersion(2)), version: 3 });

      await seed();

      await expect(pricing.getCurrentVersion()).resolves.toBe(3);
    });

    it('accepts a version with the same content, whoever published it', async () => {
      await seed();
      const paid = await seededVersion(1);
      await clearFirestore();
      await publish(paid);

      const { changes } = await seed();

      await expect(pricing.getVersion(1)).resolves.toEqual({ value: paid, ...byAnAdmin });
      await expect(pricing.getCurrentVersion()).resolves.toBe(2);
      expect(changes).toEqual(
        expect.arrayContaining([
          { record: 'pricingScheduleVersions/1', outcome: 'unchanged' },
          { record: 'pricingScheduleVersions/2', outcome: 'created' },
          { record: 'pricingSchedules/current', outcome: 'repaired' },
        ]),
      );
    });

    it('refuses a version with other content, naming it, and leaves it alone', async () => {
      await seed();
      const other = { ...(await seededVersion(1)), waiver: { program: 'another-program' } };
      await clearFirestore();
      await publish(other);

      await expect(seed()).rejects.toThrow(/pricingScheduleVersions\/1 .*add a new version/);

      await expect(pricing.getVersion(1)).resolves.toEqual({ value: other, ...byAnAdmin });
      await expect(pricing.getCurrentVersion()).resolves.toBe(1);
    });
  });

  describe('users', () => {
    it.each([
      ['seed-admin', []],
      ['seed-client', ['client']],
      ['seed-professional', ['professional']],
    ])('include %s, with the Roles %j', async (uid, roles) => {
      await seed();

      await expect(users.get(asUserId(uid))).resolves.toEqual({ id: uid, roles, reviewer: null });
    });

    async function eligibleReviewers(tier: PanelTier): Promise<string[]> {
      const schedule = await pricing.getCurrent();
      if (schedule === undefined) throw new Error('no Pricing Schedule is current');
      const job = jobIn('accepting-applications', {
        clientId: asUserId('seed-client'),
        roleId: asRoleId('seed-role-data-analyst'),
        pricing: freezePricing(tier, schedule),
      });
      const { docs } = await emulatorFirestore().collection('users').get();
      const stored = await Promise.all(docs.map(({ id }) => users.get(asUserId(id))));
      return stored
        .map((user) => (user?.roles.includes('reviewer') ? toReviewerProfile(user) : null))
        .filter((reviewer) => reviewer !== null)
        .filter(
          (reviewer) =>
            checkReviewerEligibility({
              reviewer,
              job,
              activeAssignmentCount: 0,
              maxActiveEvaluations: 2,
              hasAppliedToJob: false,
              hasPriorAssignmentOnJob: false,
            }).eligible,
        )
        .map(({ userId }) => userId);
    }

    // A Senior panel that loses a Reviewer and then expands uses six different ones.
    it('include six Reviewers for a Senior Job, and seven for a Standard one', async () => {
      await seed();

      const seniors = [
        'seed-reviewer-2',
        'seed-reviewer-3',
        'seed-reviewer-4',
        'seed-reviewer-5',
        'seed-reviewer-6',
        'seed-reviewer-volunteer',
      ];
      await expect(eligibleReviewers('senior')).resolves.toEqual(seniors);
      await expect(eligibleReviewers('standard')).resolves.toEqual(['seed-reviewer-1', ...seniors]);
    });

    it('include one volunteer Reviewer, with an active pilot agreement', async () => {
      await seed();

      const volunteer = await users.get(asUserId('seed-reviewer-volunteer'));
      const paid = await users.get(asUserId('seed-reviewer-6'));

      const agreement = volunteer?.reviewer?.volunteerAgreement ?? null;
      expect(agreement?.program).toBe('pilot');
      expect(isVolunteerAgreementActive(agreement, new SystemClock().now())).toBe(true);
      expect(paid?.reviewer?.volunteerAgreement).toBeNull();
    });

    it.each([
      ['edited', { schemaVersion: 1, roles: ['client', 'reviewer'], reviewer: null }],
      ['corrupt', { userType: 'client' }],
      ['extended', { schemaVersion: 1, roles: ['client'], reviewer: null, userType: 'client' }],
    ])('have an %s document reset', async (_label, data) => {
      await seed();
      const before = await everythingStored();
      await emulatorFirestore().doc('users/seed-client').set(data);

      const { changes } = await seed();

      await expect(everythingStored()).resolves.toEqual(before);
      expect(changes.filter(({ outcome }) => outcome !== 'unchanged')).toEqual([
        { record: 'users/seed-client', outcome: 'repaired' },
      ]);
    });
  });

  describe('accounts', () => {
    it('let the admin sign in with the documented password and act as an Admin', async () => {
      await seed();

      const cookie = await signIn('seed-admin@sieve.test', 'sieve-emulator');

      expect(requireAdmin(await principal(cookie))).toEqual({
        kind: 'admin',
        userId: 'seed-admin',
      });
    });

    it.each([
      ['seed-client', 'client'],
      ['seed-professional', 'professional'],
      ['seed-reviewer-1', 'reviewer'],
      ['seed-reviewer-volunteer', 'reviewer'],
    ] as const)('let %s act as a %s, and not as an Admin', async (uid, role) => {
      await seed();

      const user = await principal(await signIn(`${uid}@sieve.test`, 'sieve-emulator'));

      expect(requireRole(user, role)).toEqual({ kind: role, userId: uid });
      expect(() => requireAdmin(user)).toThrow(ForbiddenError);
    });

    it('follow SEED_PASSWORD and SEED_EMAIL_TEMPLATE, reporting where the password came from', async () => {
      const { password } = await seed('demo-sieve', 'dev', {
        SEED_PASSWORD: 'a-private-password',
        SEED_EMAIL_TEMPLATE: 'dev+{id}@example.com',
      });

      await expect(signIn('dev+seed-client@example.com', 'a-private-password')).resolves.toBeTypeOf(
        'string',
      );
      expect(password).toEqual({ source: 'SEED_PASSWORD', keptFor: [] });
    });

    it('keep their password on a later run, which reports it', async () => {
      await seed();
      await emulatorAuth().deleteUser('seed-client');

      const { password } = await seed('demo-sieve', 'dev', { SEED_PASSWORD: 'a-new-password' });

      await expect(signIn('seed-admin@sieve.test', 'sieve-emulator')).resolves.toBeTypeOf('string');
      await expect(signIn('seed-client@sieve.test', 'a-new-password')).resolves.toBeTypeOf(
        'string',
      );
      expect(password.keptFor).toHaveLength(9);
      expect(password.keptFor).not.toContain('seed-client');
    });

    it.each<[string, string, (auth: Auth) => Promise<unknown>]>([
      [
        'another email',
        'seed-client',
        (auth) => auth.updateUser('seed-client', { email: 'moved@sieve.test' }),
      ],
      [
        'an unverified email',
        'seed-client',
        (auth) => auth.updateUser('seed-client', { emailVerified: false }),
      ],
      ['a lost admin claim', 'seed-admin', (auth) => auth.setCustomUserClaims('seed-admin', null)],
      [
        'an admin claim that is not theirs',
        'seed-client',
        (auth) => auth.setCustomUserClaims('seed-client', { admin: true }),
      ],
    ])('are repaired after %s', async (_label, uid, edit) => {
      await seed();
      await edit(emulatorAuth());

      const { changes } = await seed();

      expect(changes.filter(({ outcome }) => outcome !== 'unchanged')).toEqual([
        { record: `auth/${uid}`, outcome: 'repaired' },
      ]);
      const account = await emulatorAuth().getUser(uid);
      expect(account).toMatchObject({ email: `${uid}@sieve.test`, emailVerified: true });
      expect(account.customClaims?.['admin'] === true).toBe(uid === 'seed-admin');
    });
  });

  it("never touches records it doesn't own", async () => {
    await emulatorAuth().createUser({ uid: 'ada', email: 'ada@sieve.test', password: 'ada-ada' });
    await emulatorAuth().setCustomUserClaims('ada', { admin: true });
    await emulatorFirestore().doc('users/ada').set({ userType: 'client' });
    await emulatorFirestore().doc('categories/design').set({ name: 'Design', subcategories: [] });
    const before = await everythingStored();

    await seed();

    const after = await everythingStored();
    expect(after.documents).toEqual(expect.objectContaining(before.documents));
    expect(after.accounts['ada']).toEqual(before.accounts['ada']);
  });

  // No repository reads categories until issue 16: the legacy pages read these documents directly.
  describe('legacy categories', () => {
    interface LegacyCategory {
      readonly name: string;
      readonly subcategories: readonly { readonly name: string; readonly skills: unknown }[];
    }

    async function storedCategories(): Promise<Record<string, LegacyCategory>> {
      const { docs } = await emulatorFirestore().collection('categories').get();
      return Object.fromEntries(docs.map((doc) => [doc.id, doc.data() as LegacyCategory]));
    }

    it("are the assessment framework's three, in the shape the legacy pages read", async () => {
      await seed();

      const subcategory = (name: string) => ({
        name,
        skills: expect.arrayContaining([expect.any(String)]) as unknown,
      });
      await expect(storedCategories()).resolves.toEqual({
        'seed-category-software-engineering': {
          name: 'Software Engineering',
          subcategories: [
            subcategory('Full Stack Development'),
            subcategory('Front-End Development'),
            subcategory('Back-End Development'),
          ],
        },
        'seed-category-cybersecurity': {
          name: 'Cybersecurity',
          subcategories: [
            subcategory('Penetration Testing'),
            subcategory('Vulnerability Assessment'),
          ],
        },
        'seed-category-data-science': {
          name: 'Data Science',
          subcategories: [subcategory('Machine Learning'), subcategory('Data Analysis')],
        },
      });
    });

    it('are reset after an edit', async () => {
      await seed();
      const before = await everythingStored();
      await emulatorFirestore().doc('categories/seed-category-cybersecurity').update({ name: 'X' });

      const { changes } = await seed();

      await expect(everythingStored()).resolves.toEqual(before);
      expect(changes).toContainEqual({
        record: 'categories/seed-category-cybersecurity',
        outcome: 'repaired',
      });
    });
  });
});
