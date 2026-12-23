import { Timestamp } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';
import { asUserId, instant, money } from '../../domain';
import { idSchema, instantSchema, instantToTimestamp, moneySchema } from './codecs';

describe('Instant codec', () => {
  it('stores an Instant as the Timestamp of the same millisecond', () => {
    expect(instantToTimestamp(instant(1_764_712_800_123))).toEqual(
      new Timestamp(1_764_712_800, 123_000_000),
    );
  });

  it('reads a Timestamp back as the Instant it was stored from', () => {
    const at = instant(1_764_712_800_123);

    expect(instantSchema.parse(instantToTimestamp(at))).toBe(at);
  });

  it('reads sub-millisecond precision written by other clients down to the millisecond', () => {
    expect(instantSchema.parse(new Timestamp(1_764_712_800, 123_999_999))).toBe(1_764_712_800_123);
  });

  it.each([
    ['epoch milliseconds', 1_764_712_800_123],
    ['an ISO string', '2025-12-02T22:00:00.123Z'],
    ['a time before the epoch', new Timestamp(-1, 0)],
  ])('refuses %s', (_label, stored) => {
    expect(instantSchema.safeParse(stored).success).toBe(false);
  });
});

describe('Money codec', () => {
  it('reads stored { amountMinor, currency } as Money', () => {
    expect(moneySchema.parse({ amountMinor: 15_500, currency: 'USD' })).toEqual(money(15_500));
  });

  it.each([
    ['a fractional amount', { amountMinor: 155.5, currency: 'USD' }],
    ['an unsafe integer', { amountMinor: 2 ** 53, currency: 'USD' }],
    ['an unsupported currency', { amountMinor: 15_500, currency: 'EUR' }],
    ['a missing currency', { amountMinor: 15_500 }],
    ['a decimal string', { amountMinor: '155.00', currency: 'USD' }],
  ])('refuses %s', (_label, stored) => {
    expect(moneySchema.safeParse(stored).success).toBe(false);
  });
});

describe('id codec', () => {
  const userIdSchema = idSchema(asUserId);

  it('reads a stored id as the branded id', () => {
    expect(userIdSchema.parse('client-1')).toBe(asUserId('client-1'));
  });

  it.each([
    ['an empty id', ''],
    ['an id with a slash', 'users/client-1'],
    ['a number', 7],
  ])('refuses %s as a schema mismatch, not a thrown domain error', (_label, stored) => {
    expect(userIdSchema.safeParse(stored).success).toBe(false);
  });
});
