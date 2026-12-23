import { z } from 'zod';

/**
 * Every document carries the version of its shape (ADR-0006). A change of shape bumps it and
 * teaches the collection's schema to read both versions.
 */
export const SCHEMA_VERSION = 1;

export const schemaVersionSchema = z.literal(SCHEMA_VERSION);
