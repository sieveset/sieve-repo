import type { NotifierConfig } from '../config';
import type { Logger } from '../logger';
import { createLogNotifier } from './log-notifier';
import type { Notifier } from './notifier';
import { createOneSignalNotifier } from './onesignal-notifier';
import type { RecipientDirectory } from './recipient-directory';

export interface NotifierDeps {
  /** Where OneSignal finds each recipient's verified address. The log adapter doesn't use it. */
  readonly directory: RecipientDirectory;
  readonly fetch: typeof fetch;
  readonly logger: Logger;
}

/** The Notifier the config asks for: OneSignal sends email, `log` only logs each Notification. */
export function createNotifier(config: NotifierConfig, deps: NotifierDeps): Notifier {
  if (config.kind === 'log') {
    return createLogNotifier({ appUrl: config.appUrl, logger: deps.logger });
  }
  return createOneSignalNotifier({
    appId: config.appId,
    apiKey: config.apiKey,
    appUrl: config.appUrl,
    directory: deps.directory,
    fetch: deps.fetch,
    logger: deps.logger,
  });
}
