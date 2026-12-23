// Storage encodings shared by every collection (ADR-0006).
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { instant, SUPPORTED_CURRENCIES, type Instant, type Money } from '../../domain';

/** An Instant is stored as a Firestore Timestamp: queryable, readable in the console, TTL-ready. */
export function instantToTimestamp(at: Instant): Timestamp {
  return Timestamp.fromMillis(at);
}

/** A stored Timestamp, read as an Instant truncated to the millisecond. */
export const instantSchema: z.ZodType<Instant, z.ZodTypeDef, unknown> = z
  .instanceof(Timestamp)
  .refine((stored) => stored.toMillis() >= 0, 'before the epoch')
  .transform((stored) => instant(stored.toMillis()));

/** Money is stored as it is modelled: an integer amount in minor units and a supported currency. */
export const moneySchema: z.ZodType<Money, z.ZodTypeDef, unknown> = z.object({
  amountMinor: z.number().int().safe(),
  currency: z
    .string()
    .refine((currency) => SUPPORTED_CURRENCIES.includes(currency), 'unsupported currency'),
});

/**
 * A stored id, branded by the domain's helper (e.g. asUserId). An id the helper refuses is a schema
 * mismatch, so it surfaces as CorruptDocumentError rather than a domain ValidationError.
 */
export function idSchema<Id>(brand: (value: string) => Id): z.ZodType<Id, z.ZodTypeDef, unknown> {
  return z.string().transform((value, context) => {
    try {
      return brand(value);
    } catch {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'invalid id' });
      return z.NEVER;
    }
  });
}
