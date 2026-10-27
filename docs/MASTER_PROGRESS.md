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
| Browser verification of the 15 checklist items | ✅ | | See VERIFICATION.md |
| SEO: sitemap.xml, robots.txt, JSON-LD (RealEstateListing + Breadcrumb), noindex on filtered lists, custom 404 | ✅ | app/sitemap.ts, robots.ts, not-found.tsx | curl-verified: sitemap lists published only; /admin disallowed |
| Master data CRUD (locations, categories, amenities, developments) + staff accounts | ✅ | controllers/admin-master.controller.ts, app/admin/(panel)/master-data, staff | Live-tested: duplicates 409, in-use delete blocked, agent 403, admin cannot create ADMIN or touch SUPER_ADMIN, self role change blocked, deactivation kills sessions |
| Email (new lead, appointment updates) | 🟡 | services/mailer.service.ts | Dev mode logs only, never sends; production needs SMTP_* env |
| Automated tests (37 unit + API, DB-free) | ✅ | backend/src/__tests__ | npm test --workspace=backend: 37 pass / 0 fail |
| Blog (admin editor, public /blog + /blog/[slug], Article + Breadcrumb JSON-LD, sitemap) | ✅ | migration 20261027120000_add_blog_posts, controllers/blog.controller.ts, app/(public)/blog, app/admin/(panel)/blog | Live-tested: agent 403, unsafe cover URL rejected, draft 404, publish → public 200, <script> in body rendered as escaped text, unpublish → 404, article in sitemap |
| Playwright E2E (54 tests: 17-step golden loop + resilience, security, mobile, axe) | ✅ | frontend/e2e/*, playwright.config.ts | `npm run test:e2e`: 54 passed (1.6 min) against real stack; found and fixed 5 product bugs (see VERIFICATION.md) |
| Production hardening: boot guard for unsafe config, trust proxy, Origin (CSRF) check, /health/ready, graceful DB disconnect, upload caching, Next security headers, first-admin script | ✅ | backend/src/config/production-checks.ts, app.ts, database/scripts/create-super-admin.ts | 45 backend tests pass (8 new); create-admin refusal paths verified |
| Deployment kit (PM2, Nginx, provision/deploy/backup/restore/health scripts, cron, env template, guide) | 🟡 prepared, NOT run on a server | deploy/*, docs/DEPLOYMENT.md | Script syntax checked; backup integrity logic verified against a real dump (17 tables); server steps unexecuted |
| Accessibility + performance audit (axe in Playwright, Lighthouse) | ✅ audited, mobile perf <90 | docs/PERFORMANCE_ACCESSIBILITY.md, e2e/a11y.spec.ts | axe: 0 violations on 18 page states; Lighthouse a11y/BP/SEO 100 on all 5 pages, desktop perf 99-100, **mobile perf 83-87 (target 90 not met)** |
| Site settings CMS (hero text, contact details, hours, WhatsApp link, social links) + About / Privacy / Terms pages | ✅ | backend/src/services/site-settings.ts, controllers/settings.controller.ts, app/admin/(panel)/settings, app/(public)/{about,privacy,terms}, components/site/footer.tsx | Whitelisted keys only, https-only links, text rendered as escaped React elements; empty pages are noindex and unlinked; E2E-verified round trip with restore |
| Public developments pages (`/developments`, `/developments/[slug]`) + admin fields (developer, description, banner) | ✅ | controllers/development.controller.ts, app/(public)/developments | Only developments with published properties are public; archived-listing 404 uses uncached fetch |
| Repo secret protection (.gitignore hardening, pre-commit + pre-push scanners, history audit) | ✅ | .gitignore, .githooks/*, docs/REPO_SECURITY.md | History audited (no secrets); scanner tested with 14 attack + 13 legitimate cases and push-time bypass test; 0 false positives on all 146 tracked files |
| Still open | ⬜ | | FAQ editing, city landing pages, analytics date filters, blog cover upload, manual accessibility pass, first real VPS deployment |

## Decision log
- Kept Express/Prisma/MySQL; added routes under `/api/v1/admin` using existing controller conventions.
- Migration 20261027120000_add_blog_posts (additive, one new table) applied on owner approval to the Docker DB (localhost:3307, realestate_db) via migrate deploy; schema/DB drift check clean.
- Blog body is plain text rendered as React elements (headings, bullets, paragraphs); HTML is not supported by design (XSS).
- Property "delete" archives; never hard-deletes referenced rows.
- Publishing/featuring/archiving restricted to ADMIN+; agents may create drafts and edit their own listings.
- Public lead form creates a lead; viewing requests create a lead (`VIEWING_SCHEDULED`) + appointment so both appear in the CRM.
