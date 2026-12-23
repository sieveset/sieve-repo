import { DEFAULT_PLATFORM_SETTINGS, validatePlatformSettings } from '../shared/domain';
import { createPlatformSettingsRepository } from '../shared/infra/settings';
import type { SeedDocumentsDeps } from './documents';
import type { SeedChange } from './report';
import { seedVersions } from './versions';

export function seedPlatformSettings({ uow, reader }: SeedDocumentsDeps): Promise<SeedChange[]> {
  return seedVersions(uow, {
    repository: createPlatformSettingsRepository({ reader }),
    versions: [DEFAULT_PLATFORM_SETTINGS],
    current: DEFAULT_PLATFORM_SETTINGS.version,
    validate: validatePlatformSettings,
  });
}
