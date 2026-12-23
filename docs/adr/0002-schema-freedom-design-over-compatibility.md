# Schema freedom — design quality outranks legacy compatibility

The rebuild is **not** constrained by the existing Firestore schema or by legacy backend behavior. The schema may be redesigned from the ground up wherever a cleaner design requires it; the existing data is test data only (the app has never run in production), so **data loss is acceptable and no migration or dual-read path will be built**. Where legacy behavior, clean design, and the newly defined PRD/issues conflict, **clean design and the new PRD/issues win**.

**Why:** the legacy codebase is the reason this project exists — client-asserted identity, client-driven money state, unenforced domain rules, fire-and-forget background work. Compatibility with faulty code is not a goal; preserving it would mean inheriting the defects. The goal is a new, well-designed, scalable, maintainable architecture that will last the test of time. The legacy code is reference material — a source of requirements and suggestions — never a contract.

**Consequences:**

- Repositories remain the only raw-document boundary, so schema redesign stays contained: domain and services never see it.
- Compatibility with the legacy logic and backend codebase is **not a priority — including the frontend**. If a clean backend contract requires a page to change, the page changes; stable action signatures are a migration convenience (migrate one flow at a time with minimal churn), not a constraint.
- An agent implementing from the legacy code must treat everything it finds as a *suggestion*, and must resolve any contradiction in favor of the PRD, `CONTEXT.md`, and these ADRs.
