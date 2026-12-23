import type { Brand } from './brand';
import { ValidationError } from './errors';

/**
 * A point in time as UTC epoch milliseconds. The domain never reads the clock:
 * every command receives `now: Instant` from its caller.
 */
export type Instant = Brand<number, 'Instant'>;

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export function instant(epochMs: number): Instant {
  if (!Number.isSafeInteger(epochMs) || epochMs < 0) {
    throw new ValidationError([{ path: 'instant', code: 'invalid-instant' }]);
  }
  return epochMs as Instant;
}

export function addMinutes(at: Instant, minutes: number): Instant {
  return instant(at + minutes * MINUTE_MS);
}

export function addHours(at: Instant, hours: number): Instant {
  return instant(at + hours * HOUR_MS);
}

export function addDays(at: Instant, days: number): Instant {
  return instant(at + days * DAY_MS);
}

/** a < b */
export function isBefore(a: Instant, b: Instant): boolean {
  return a < b;
}

/** a > b */
export function isAfter(a: Instant, b: Instant): boolean {
  return a > b;
}

/** a >= b */
export function isAtOrAfter(a: Instant, b: Instant): boolean {
  return a >= b;
}

/** The earlier of two instants. */
export function earliest(a: Instant, b: Instant): Instant {
  return a <= b ? a : b;
}
