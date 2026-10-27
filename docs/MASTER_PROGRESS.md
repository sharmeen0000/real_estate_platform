# ApnaProperty — Master Progress

Legend: ✅ verified · 🟡 built, typechecks/builds, **not yet exercised end-to-end** · ⬜ not built

| Module | Status | Files | Evidence |
| --- | --- | --- | --- |
| Backend typecheck + frontend typecheck + `next build` | ✅ | — | `tsc --noEmit` clean (backend, frontend); `next build` succeeded (13 routes) |
| Public lead + viewing APIs (`POST /public/leads`, `/public/appointments`) | 🟡 | `controllers/public-lead.controller.ts`, `validators/lead.validator.ts` | Rate-limited, honeypot, 10-min duplicate guard, notifies staff |
| Admin property CRUD, status/publish, images (sharp → WebP) | 🟡 | `controllers/admin-property.controller.ts`, `services/storage.service.ts` | Agents limited to own listings; publish needs ≥1 image and admin role |
| Admin leads/appointments/analytics/notifications | 🟡 | `controllers/admin-crm.controller.ts`, `routes/admin.routes.ts` | Agents see only assigned leads/appointments |
| Frontend API client (in-memory token, single-flight refresh) | 🟡 | `lib/api.ts`, `lib/auth-context.tsx` | |
| Public site (home, listings+filters, detail, contact) | 🟡 | `app/(public)/**`, `components/site/**` | URL-driven filters, SSR |
| Admin panel (login, dashboard, properties, leads, appointments) | 🟡 | `app/admin/**`, `components/admin/**` | |
| Browser verification of the 15 checklist items | ⬜ | | Pending DB/servers (see `docs/VERIFICATION.md`) |
| Blog, CMS, master data CRUD, user mgmt, SEO files, email, tests | ⬜ | | See AUDIT_REPORT gaps |

## Decision log
- Kept Express/Prisma/MySQL; added routes under `/api/v1/admin` using existing controller conventions.
- No schema change was needed for this phase (no migration created or applied).
- Property "delete" archives; never hard-deletes referenced rows.
- Publishing/featuring/archiving restricted to ADMIN+; agents may create drafts and edit their own listings.
- Public lead form creates a lead; viewing requests create a lead (`VIEWING_SCHEDULED`) + appointment so both appear in the CRM.
