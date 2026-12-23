import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  HOUR_MS,
  MINUTE_MS,
  ValidationError,
  addDays,
  addHours,
  addMinutes,
  earliest,
  instant,
  isAfter,
  isAtOrAfter,
  isBefore,
} from './index';

describe('instant', () => {
  it('constants', () => {
    expect(MINUTE_MS).toBe(60_000);
    expect(HOUR_MS).toBe(3_600_000);
    expect(DAY_MS).toBe(86_400_000);
  });

  it('instant() accepts non-negative safe integers only', () => {
    expect(instant(0)).toBe(0);
    expect(instant(1_798_761_600_000)).toBe(1_798_761_600_000);
    for (const bad of [
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      expect(() => instant(bad)).toThrow(ValidationError);
    }
  });

  it('add helpers', () => {
    const t = instant(1_000_000);
    expect(addMinutes(t, 30)).toBe(1_000_000 + 30 * MINUTE_MS);
    expect(addHours(t, 2)).toBe(1_000_000 + 2 * HOUR_MS);
    expect(addDays(t, 7)).toBe(1_000_000 + 7 * DAY_MS);
    expect(addHours(t, 0)).toBe(t);
  });

  it('comparisons', () => {
    const a = instant(10);
    const b = instant(20);
    expect(isBefore(a, b)).toBe(true);
    expect(isBefore(b, a)).toBe(false);
    expect(isBefore(a, a)).toBe(false);
    expect(isAfter(b, a)).toBe(true);
    expect(isAfter(a, a)).toBe(false);
    expect(isAtOrAfter(a, a)).toBe(true);
    expect(isAtOrAfter(b, a)).toBe(true);
    expect(isAtOrAfter(a, b)).toBe(false);
    expect(earliest(a, b)).toBe(a);
    expect(earliest(b, a)).toBe(a);
    expect(earliest(a, a)).toBe(a);
  });
});
