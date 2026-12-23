# Repositories map with pure functions, parse on read, and version every document

Every repository converts between Firestore documents and domain models with two pure functions per collection, `toDoc(model)` and `fromDoc(id, data)`, rather than Firestore's `withConverter`. `fromDoc` parses the raw data with a zod schema and throws `CorruptDocumentError { collection, id, issues }` on any mismatch. Every document carries `schemaVersion` (starting at `1`). Storage encodings are fixed: an `Instant` is stored as a Firestore `Timestamp`, and `Money` as `{ amountMinor: integer, currency }`.

**Why:** pure mappers are unit-testable without Firestore or the emulator, and they cover every write path. The Admin SDK's `update()` bypasses converters, so a converter-based mapping would leave partial updates unchecked. Parsing on read turns a malformed document into a loud, attributable error at the boundary, instead of a wrong value travelling into a domain that assumes valid input (ADR-0005: the domain has no zod and no runtime checks of shape). `schemaVersion` costs one field now and gives a future migration something to branch on. ADR-0002 rules out migrations for the rebuild, not forever. A `Timestamp` keeps instants queryable, readable in the console, and usable for TTL policies, where an epoch number would not be.

**Considered options:**
- `withConverter`: idiomatic, but bypassed by `update()` and harder to test without Firestore.
- Trusting stored data (cast on read): less code, but corruption surfaces far from its cause.
- Epoch-millisecond numbers for `Instant`: matches the domain type exactly, but loses console readability, TTL, and Firestore's native time queries.

**Consequences:** each collection has a `<collection>.schema.ts` (zod) and a `<collection>.mapper.ts` beside its repository, both private to the owning feature. Partial updates are expressed as domain-level saves (`toDoc` of the new model, or a typed field patch built from it), never as hand-written field paths in services. Changing a document's shape means bumping `schemaVersion` and teaching `fromDoc` to read both versions, or, while ADR-0002's no-migration window is open, deleting the data.
