import type { PlatformSettings } from '../../domain';
import { VersionedDocuments, type VersionedDocumentsDeps } from '../persistence';
import { PLATFORM_SETTINGS_CODEC } from './platform-settings.mapper';

/** Versions in `platformSettingsVersions/{N}`, the pointer at `platformSettings/current`. */
export type PlatformSettingsRepository = VersionedDocuments<PlatformSettings>;

export function createPlatformSettingsRepository(
  deps: VersionedDocumentsDeps,
): PlatformSettingsRepository {
  return new VersionedDocuments(
    deps,
    { versions: 'platformSettingsVersions', pointer: 'platformSettings' },
    PLATFORM_SETTINGS_CODEC,
  );
}
