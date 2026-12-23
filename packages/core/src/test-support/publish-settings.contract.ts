// One behavioural suite for publishSettings, run on the in-memory fake (project core) and on
// Firestore (project core-firestore): publishing is one atomic unit of work on both.
import { describe, expect, it } from 'vitest';
import {
  ActorNotAllowedError,
  adminActor,
  asUserId,
  clientActor,
  DEFAULT_PLATFORM_SETTINGS,
  instant,
  SYSTEM_ACTOR,
  ValidationError,
  type Actor,
  type PlatformSettings,
} from '../shared/domain';
import {
  createPlatformSettingsRepository,
  publishSettings,
  type SettingsDraft,
} from '../shared/infra/settings';
import { DocumentAlreadyExistsError, type UnitOfWorkDeps } from '../shared/infra/uow';
import { FakeIdGenerator } from './fake-id-generator';
import { FakeLogger } from './fake-logger';
import type { Backend } from './unit-of-work.contract';

/** Settings carrying a version of their own (2): publishing must assign the version, not take it. */
const DRAFT: SettingsDraft = DEFAULT_PLATFORM_SETTINGS;
const ADMIN = adminActor(asUserId('admin-1'));
const NOW = instant(1_764_712_800_123);

export function describePublishSettingsContract(
  backend: string,
  makeBackend: (deps: UnitOfWorkDeps) => Backend,
): void {
  function setup() {
    const { uow, reader } = makeBackend({
      ids: new FakeIdGenerator('uow'),
      logger: new FakeLogger(),
    });
    const settings = createPlatformSettingsRepository({ reader });
    const publish = (draft: SettingsDraft, actor: Actor = ADMIN) =>
      publishSettings({ uow, settings }, draft, actor, NOW);
    return { uow, settings, publish };
  }

  describe(`publishSettings contract (${backend})`, () => {
    it('publishes the first settings as version 1 and makes them current', async () => {
      const { settings, publish } = setup();

      const published = await publish(DRAFT);

      const expected: PlatformSettings = { ...DRAFT, version: 1 };
      expect(published).toEqual(expected);
      await expect(settings.getCurrent()).resolves.toEqual(expected);
    });

    it('publishes the next settings as the next version, recording who and when', async () => {
      const { settings, publish } = setup();
      await publish(DRAFT);

      await publish({ ...DRAFT, occcThreshold: 0.8 });

      await expect(settings.getCurrent()).resolves.toEqual({
        ...DRAFT,
        occcThreshold: 0.8,
        version: 2,
      });
      await expect(settings.getVersion(2)).resolves.toMatchObject({
        publishedAt: NOW,
        publishedBy: 'admin-1',
      });
    });

    it('moves the pointer only together with the new version', async () => {
      const { uow, settings, publish } = setup();
      await publish(DRAFT);
      await uow.run((tx) => {
        settings.createVersion(
          tx,
          { ...DRAFT, version: 2 },
          { publishedAt: NOW, publishedBy: null },
        );
        return Promise.resolve();
      });

      await expect(publish({ ...DRAFT, occcThreshold: 0.8 })).rejects.toThrow(
        DocumentAlreadyExistsError,
      );
      await expect(settings.getCurrentVersion()).resolves.toBe(1);
    });

    it.each([
      ['a client', clientActor(asUserId('client-1'))],
      ['the system', SYSTEM_ACTOR],
    ])('refuses %s, publishing nothing', async (_label, actor) => {
      const { settings, publish } = setup();

      await expect(publish(DRAFT, actor)).rejects.toThrow(ActorNotAllowedError);
      await expect(settings.getCurrentVersion()).resolves.toBeUndefined();
    });

    it('refuses invalid settings, publishing nothing', async () => {
      const { settings, publish } = setup();

      await expect(publish({ ...DRAFT, occcThreshold: 1.5 })).rejects.toThrow(ValidationError);
      await expect(settings.getCurrentVersion()).resolves.toBeUndefined();
    });
  });
}
