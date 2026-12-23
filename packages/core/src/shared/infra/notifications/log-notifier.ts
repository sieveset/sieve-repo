import type { Logger } from '../logger';
import { renderEmail } from './email';
import type { Notifier } from './notifier';

export interface LogNotifierOptions {
  /** The app's absolute base URL, for the logged link. */
  readonly appUrl: string;
  readonly logger: Logger;
}

/**
 * Sends nothing: logs each Notification instead, for the emulators and local runs. It logs the
 * kind, recipient uid, subject and link, never an address or the HTML. It never reports a delivery
 * failure; a bug (in rendering, say) still rejects, so it fails loudly before it reaches OneSignal.
 */
export function createLogNotifier({ appUrl, logger }: LogNotifierOptions): Notifier {
  return {
    notify(notification) {
      // Inside a promise, so even a bug rejects instead of throwing, as Notifier requires.
      return Promise.resolve().then(() => {
        const { subject, link } = renderEmail(notification, { appUrl });
        logger.info('Notification (log only, not sent)', {
          kind: notification.kind,
          to: notification.to,
          subject,
          ...(link !== undefined && { link }),
        });
      });
    },
  };
}
