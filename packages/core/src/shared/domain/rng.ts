import { InvariantViolationError } from './errors';

/** Source of randomness injected into domain code. `nextFloat` returns a value in [0, 1). */
export interface Rng {
  nextFloat(): number;
}

/** Deterministic seeded generator (mulberry32). Used by tests; production injects a crypto-backed Rng. */
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return {
    nextFloat(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Uniform integer in [0, maxExclusive). */
export function nextInt(rng: Rng, maxExclusive: number): number {
  if (!Number.isSafeInteger(maxExclusive) || maxExclusive <= 0) {
    throw new InvariantViolationError('next-int-bound-must-be-positive');
  }
  const value = rng.nextFloat();
  if (!(value >= 0 && value < 1)) {
    throw new InvariantViolationError('rng-out-of-range');
  }
  return Math.floor(value * maxExclusive);
}

/**
 * Picks `count` distinct items uniformly at random (partial Fisher–Yates), in pick order.
 * Does not modify `items`.
 */
export function sampleWithoutReplacement<T>(items: readonly T[], count: number, rng: Rng): T[] {
  if (!Number.isSafeInteger(count) || count < 0 || count > items.length) {
    throw new InvariantViolationError('sample-size-out-of-range');
  }
  const pool = [...items];
  const picked: T[] = [];
  for (let i = 0; i < count; i += 1) {
    const j = i + nextInt(rng, pool.length - i);
    const chosen = pool[j] as T;
    pool[j] = pool[i] as T;
    pool[i] = chosen;
    picked.push(chosen);
  }
  return picked;
}
