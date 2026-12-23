import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  InvariantViolationError,
  mulberry32,
  nextInt,
  sampleWithoutReplacement,
  type Rng,
} from './index';

describe('rng', () => {
  it('mulberry32 is deterministic per seed and returns floats in [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 20 }, () => a.nextFloat());
    const seqB = Array.from({ length: 20 }, () => b.nextFloat());
    expect(seqA).toEqual(seqB);
    expect(seqA.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(mulberry32(43).nextFloat()).not.toBe(seqA[0]);
  });

  it('mulberry32 matches the reference sequence for seed 1', () => {
    const r = mulberry32(1);
    expect([r.nextFloat(), r.nextFloat(), r.nextFloat()].map((x) => x.toFixed(10))).toEqual([
      '0.6270739406',
      '0.0027357212',
      '0.5274470400',
    ]);
  });

  it('nextInt returns integers in [0, max) and validates inputs', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 100; i += 1) {
      const v = nextInt(r, 5);
      expect(Number.isInteger(v) && v >= 0 && v < 5).toBe(true);
    }
    expect(() => nextInt(r, 0)).toThrow(InvariantViolationError);
    expect(() => nextInt(r, 1.5)).toThrow(InvariantViolationError);
    const broken: Rng = { nextFloat: () => 1 };
    expect(() => nextInt(broken, 3)).toThrow(InvariantViolationError);
    const negative: Rng = { nextFloat: () => -0.1 };
    expect(() => nextInt(negative, 3)).toThrow(InvariantViolationError);
  });

  it('sampleWithoutReplacement picks distinct items and leaves the input untouched', () => {
    const items = ['a', 'b', 'c', 'd', 'e'] as const;
    const copy = [...items];
    const picked = sampleWithoutReplacement(items, 3, mulberry32(9));
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
    expect(picked.every((p) => items.includes(p))).toBe(true);
    expect([...items]).toEqual(copy);
    expect(sampleWithoutReplacement(items, 0, mulberry32(9))).toEqual([]);
    expect([...sampleWithoutReplacement(items, 5, mulberry32(9))].sort()).toEqual([...items]);
    expect(() => sampleWithoutReplacement(items, 6, mulberry32(9))).toThrow(
      InvariantViolationError,
    );
    expect(() => sampleWithoutReplacement(items, -1, mulberry32(9))).toThrow(
      InvariantViolationError,
    );
  });

  it('property: always distinct, always from the input', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.integer(), { maxLength: 30 }),
        fc.nat(),
        fc.integer(),
        (arr, k, seed) => {
          const count = arr.length === 0 ? 0 : k % (arr.length + 1);
          const out = sampleWithoutReplacement(arr, count, mulberry32(seed));
          expect(out).toHaveLength(count);
          expect(new Set(out).size).toBe(count);
          expect(out.every((x) => arr.includes(x))).toBe(true);
        },
      ),
    );
  });
});
