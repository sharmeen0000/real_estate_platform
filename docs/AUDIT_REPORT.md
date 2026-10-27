# ApnaProperty — Repository Audit

Audit date: 2026-10-27. Branch: `feature/phase2`. Confirmed project: ApnaProperty (monorepo `frontend/`, `backend/`, `database/`; package names still say `@apexestates/*`, a cosmetic leftover).

## Verified at audit time (before this session's changes)
| Area | Finding |
| --- | --- |
| Backend auth (login/refresh/logout/me) | Code present and coherent: bcrypt, SHA-256 hashed refresh tokens, rotation, reuse detection, family revocation, httpOnly cookie. |
| Public catalog APIs (6 endpoints) | Present; only `PUBLISHED` properties exposed. |
| Prisma schema + 2 migrations | Present; covers users, properties, images, leads, activities, appointments, notifications, audit logs, site settings, refresh tokens. |
| Frontend | Only a placeholder home page + 3 UI primitives. **No admin login, no public site existed.** The "admin login integration" was never implemented. |
| Admin/CRM/lead/appointment APIs | **Missing** (only documented in API_SPEC.md). |
| Tests | **None exist** (no test runner, no Playwright). The "53 auth assertions" are not in the repo. |
| Docker daemon | Was not running at audit start; app/DB could not be exercised. |

## Gaps still open (not built)
Blog/articles, FAQ and CMS editing, master-data CRUD (locations/categories/amenities/developments), user management UI/API, developments public pages, city landing pages, About/Privacy/Terms pages, sitemap/robots/JSON-LD, SMTP email sending, analytics date filters, CSRF token for cookie endpoints (mitigated today by `SameSite=Lax` + JSON-only + CORS allow-list), automated tests, Lighthouse measurements, deployment scripts. Blog and CMS likely need a schema migration (requires approval).

## Known issues / risks
- `.env` is gitignored (good). Dev JWT secrets in `.env.example` must be replaced in production.
- Package/container names still use "apexestates".
- Seed data references `/uploads/...webp` files that do not exist on disk; the UI shows a graceful fallback.
- Login rate limit is 5 per 15 min per IP (strict for shared offices).
- `refresh` accepts any origin with the cookie; `SameSite=Lax` blocks cross-site POST cookies, but add an Origin check before production.
