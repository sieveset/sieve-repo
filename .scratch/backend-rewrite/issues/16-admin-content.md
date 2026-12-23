# 16 — Admin: content (categories, testimonials, legal pages)

Status: ready-for-agent

## Parent

`.scratch/backend-rewrite/PRD.md`

## What to build

Content management feeding the public pages:

- Categories CRUD (used by the Job wizard and public pages).
- Testimonials management.
- **Legal pages:** the terms, privacy and cookies pages and their admin editor (the legacy `content` collection). They're needed at launch.
- (Blog/careers are out of scope for month one — the content module is shaped so posts/careers can slot in later without redesign.)
- Claim-gated admin services; React Query list pages; public pages are rendered on the server (ADR-0007).
- Old content admin actions replaced.

## Acceptance criteria

- [ ] Admin can create/edit/disable categories; the Job wizard reflects current categories
- [ ] Admin can manage testimonials; public page reflects them
- [ ] Non-admin rejected on all content mutations
- [ ] Old content admin action code deleted
- [ ] The seed's legacy categories module (`packages/core/src/seed/legacy-categories.ts`) is replaced by one that uses the new repository and overwrites the same ids (`seed-category-…`)
- [ ] Admin can edit the terms, privacy and cookies pages; the public pages show the current text, rendered on the server
- [ ] Legacy access removed in the same change that writes the first new-shaped document: the `categories`, `testimonials` and `content` rules, their tests are gone, and every remaining page that used them is replaced or shows the shared "unavailable" component (issue 02 task 5). No page loads forever

## Blocked by

- `14-admin-core.md`

## Comments

- 2026-11-14 — Infra grilling session (issue 02, ADR-0007, PRD A16): public read paths (categories, testimonials) are rendered on the server, not read by the client SDK. Remove this feature's legacy rules blocks.
- 2026-12-07 — Issue 02 task 5 grilling: this issue takes over the legal pages and removes the `categories`, `testimonials` and `content` rules. The admin careers page is deleted. The blog stays on its legacy rules until issue 28 decides whether to migrate or delete it.
