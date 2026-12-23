// Platform settings versions <-> PlatformSettings (ADR-0006). Private to shared/infra/settings.
import type { PlatformSettings } from '../../domain';
import type { VersionedCodec } from '../persistence';
import { platformSettingsSchema } from './platform-settings.schema';

export const PLATFORM_SETTINGS_CODEC: VersionedCodec<PlatformSettings> = {
  toDoc: (settings) => ({
    ...settings,
    passMarks: settings.passMarks.map(({ roleId, passMark }) => ({ roleId, passMark })),
  }),
  schema: platformSettingsSchema,
};
