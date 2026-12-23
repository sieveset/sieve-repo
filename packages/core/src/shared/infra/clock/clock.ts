import { instant, type Instant } from '../../domain';

/** The only way server code reads the time. Services read `now` once per operation and pass it to the domain. */
export interface Clock {
  now(): Instant;
}

export class SystemClock implements Clock {
  now(): Instant {
    return instant(Date.now());
  }
}
