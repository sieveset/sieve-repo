import 'server-only';
import { getConfig } from '@sieve/core/infra/config';
import { auth } from '@sieve/core/infra/firebase';
import {
  createNotifier,
  FirebaseRecipientDirectory,
  type Notifier,
} from '@sieve/core/infra/notifications';
import { logger } from './deps';

let notifier: Notifier | undefined;

/** The app's Notifier, from the config: OneSignal on sieve-dev and sieve-prod, logs elsewhere. */
export function getNotifier(): Notifier {
  notifier ??= createNotifier(getConfig().notifier, {
    directory: new FirebaseRecipientDirectory(auth()),
    // Called through a closure: a detached `fetch` can lose its `this`.
    fetch: (input, init) => fetch(input, init),
    logger,
  });
  return notifier;
}
