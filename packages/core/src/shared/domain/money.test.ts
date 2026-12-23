import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  InvariantViolationError,
  SUPPORTED_CURRENCIES,
  ValidationError,
  addMoney,
  compareMoney,
  isNegativeMoney,
  isPositiveMoney,
  isZeroMoney,
  money,
  moneyEquals,
  negateMoney,
  subtractMoney,
  zeroMoney,
  type Money,
} from './index';

const EUR: Money = { amountMinor: 100, currency: 'EUR' };

describe('money', () => {
  it('pilot supports USD only', () => {
    expect(SUPPORTED_CURRENCIES).toEqual(['USD']);
  });

  it('money() builds USD by default and validates', () => {
    expect(money(995)).toEqual({ amountMinor: 995, currency: 'USD' });
    expect(money(-5, 'USD')).toEqual({ amountMinor: -5, currency: 'USD' });
    expect(() => money(1.5)).toThrow(ValidationError);
    expect(() => money(Number.NaN)).toThrow(ValidationError);
    expect(() => money(1, 'EUR')).toThrow(ValidationError);
    expect(zeroMoney()).toEqual({ amountMinor: 0, currency: 'USD' });
  });

  it('arithmetic', () => {
    expect(addMoney(money(100), money(250))).toEqual(money(350));
    expect(subtractMoney(money(100), money(250))).toEqual(money(-150));
    expect(negateMoney(money(7))).toEqual(money(-7));
    expect(Object.is(negateMoney(money(0)).amountMinor, 0)).toBe(true);
  });

  it('comparisons and predicates', () => {
    expect(compareMoney(money(1), money(2))).toBeLessThan(0);
    expect(compareMoney(money(2), money(2))).toBe(0);
    expect(compareMoney(money(3), money(2))).toBeGreaterThan(0);
    expect(moneyEquals(money(2), money(2))).toBe(true);
    expect(moneyEquals(money(2), money(3))).toBe(false);
    expect(moneyEquals(money(100), EUR)).toBe(false);
    expect(isPositiveMoney(money(1))).toBe(true);
    expect(isPositiveMoney(money(0))).toBe(false);
    expect(isNegativeMoney(money(-1))).toBe(true);
    expect(isNegativeMoney(money(0))).toBe(false);
    expect(isZeroMoney(money(0))).toBe(true);
    expect(isZeroMoney(money(1))).toBe(false);
  });

  it('mixing currencies is an invariant violation', () => {
    expect(() => addMoney(money(1), EUR)).toThrow(InvariantViolationError);
    expect(() => subtractMoney(money(1), EUR)).toThrow(InvariantViolationError);
    expect(() => compareMoney(money(1), EUR)).toThrow(InvariantViolationError);
  });

  it('property: add then subtract is identity', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1e12, max: 1e12 }),
        fc.integer({ min: -1e12, max: 1e12 }),
        (a, b) => {
          expect(subtractMoney(addMoney(money(a), money(b)), money(b))).toEqual(money(a));
        },
      ),
    );
  });
});
