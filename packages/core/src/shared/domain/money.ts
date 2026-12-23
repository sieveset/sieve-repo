import { InvariantViolationError, ValidationError } from './errors';

/** ISO 4217 code. Only SUPPORTED_CURRENCIES are accepted by `money()`; the pilot is USD-only. */
export type Currency = string;
export const SUPPORTED_CURRENCIES: readonly Currency[] = ['USD'];

/** Money in integer minor units (cents). Never use floating-point amounts. */
export interface Money {
  readonly amountMinor: number;
  readonly currency: Currency;
}

export function money(amountMinor: number, currency: Currency = 'USD'): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new ValidationError([{ path: 'amountMinor', code: 'not-an-integer' }]);
  }
  if (!SUPPORTED_CURRENCIES.includes(currency)) {
    throw new ValidationError([{ path: 'currency', code: 'unsupported-currency' }]);
  }
  return { amountMinor, currency };
}

export function zeroMoney(currency: Currency = 'USD'): Money {
  return money(0, currency);
}

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new InvariantViolationError('currency-mismatch');
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amountMinor + b.amountMinor, a.currency);
}

export function subtractMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amountMinor - b.amountMinor, a.currency);
}

export function negateMoney(a: Money): Money {
  return money(a.amountMinor === 0 ? 0 : -a.amountMinor, a.currency);
}

/** Negative when a < b, zero when equal, positive when a > b. */
export function compareMoney(a: Money, b: Money): number {
  assertSameCurrency(a, b);
  return a.amountMinor - b.amountMinor;
}

export function moneyEquals(a: Money, b: Money): boolean {
  return a.currency === b.currency && a.amountMinor === b.amountMinor;
}

export function isPositiveMoney(a: Money): boolean {
  return a.amountMinor > 0;
}

export function isNegativeMoney(a: Money): boolean {
  return a.amountMinor < 0;
}

export function isZeroMoney(a: Money): boolean {
  return a.amountMinor === 0;
}
