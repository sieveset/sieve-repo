import {
  ActorNotAllowedError,
  requireUserId,
  validatePlatformSettings,
  type Actor,
  type Instant,
  type PlatformSettings,
} from '../../domain';
import type { UnitOfWork } from '../uow';
import type { PlatformSettingsRepository } from './platform-settings-repository';

/** Settings to publish; the version is assigned on publishing. */
export type SettingsDraft = Omit<PlatformSettings, 'version'>;

export interface PublishSettingsDeps {
  readonly uow: UnitOfWork;
  readonly settings: PlatformSettingsRepository;
}

/**
 * Publishes `draft` as the next settings version and makes it current, in one unit of work: the
 * pointer never moves without its version. Admin only (ActorNotAllowedError otherwise); invalid
 * settings throw ValidationError. A concurrent publish of the same version loses with
 * DocumentAlreadyExistsError and changes nothing. Read `now` before calling.
 */
export async function publishSettings(
  { uow, settings }: PublishSettingsDeps,
  draft: SettingsDraft,
  actor: Actor,
  now: Instant,
): Promise<PlatformSettings> {
  if (actor.kind !== 'admin') {
    throw new ActorNotAllowedError(
      'platform-settings',
      'publish-settings',
      actor.kind,
      'actor-kind',
    );
  }
  const publishedBy = requireUserId(actor);
  return uow.run(async (tx) => {
    const current = (await settings.getCurrentVersion(tx)) ?? 0;
    const next: PlatformSettings = { ...draft, version: current + 1 };
    validatePlatformSettings(next);
    settings.createVersion(tx, next, { publishedAt: now, publishedBy });
    settings.setCurrent(tx, next.version);
    return next;
  });
}
