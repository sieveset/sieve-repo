// One behavioural suite for every Notifier: the log adapter, FakeNotifier, and OneSignal over a fake
// fetch. Each must accept every kind in the catalogue.
import { describe, expect, it } from 'vitest';
import type { Notifier } from '../shared/infra/notifications';
import { EVERY_NOTIFICATION } from './notification-fixtures';

/** `makeNotifier` must be able to reach `ada`, whose verified address is ada@example.com. */
export function describeNotifierContract(name: string, makeNotifier: () => Notifier): void {
  describe(`Notifier contract (${name})`, () => {
    it.each(EVERY_NOTIFICATION)('sends $kind', async (notification) => {
      await expect(makeNotifier().notify(notification)).resolves.toBeUndefined();
    });
  });
}
