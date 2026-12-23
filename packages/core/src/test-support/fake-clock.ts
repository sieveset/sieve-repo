import { addMinutes, type Instant } from '../shared/domain';
import type { Clock } from '../shared/infra/clock';

/** A Clock that stands still until a test moves it. */
export class FakeClock implements Clock {
  private current: Instant;

  constructor(start: Instant) {
    this.current = start;
  }

  now(): Instant {
    return this.current;
  }

  set(at: Instant): void {
    this.current = at;
  }

  advanceMinutes(minutes: number): void {
    this.current = addMinutes(this.current, minutes);
  }
}
