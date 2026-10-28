# ApnaProperty — Audit Summary

This is the **starting-point audit** (2026-10-27) kept for history. The current, maintained status is in
[`REQUIREMENTS_STATUS.md`](REQUIREMENTS_STATUS.md); verification evidence is in [`VERIFICATION.md`](VERIFICATION.md) and
[`PERFORMANCE_ACCESSIBILITY.md`](PERFORMANCE_ACCESSIBILITY.md); progress by module is in [`MASTER_PROGRESS.md`](MASTER_PROGRESS.md).

Confirmed project: ApnaProperty (monorepo `frontend/`, `backend/`, `database/`; package names still say `@apexestates/*`, a cosmetic leftover).

## What existed at the start (before the work recorded in the other documents)

| Area | Finding |
| --- | --- |
| Backend auth (login/refresh/logout/me) | Present and coherent: bcrypt, SHA-256 hashed refresh tokens, rotation, reuse detection, family revocation, httpOnly cookie |
| Public catalog APIs (6 endpoints) | Present; only `PUBLISHED` properties exposed |
| Prisma schema + 2 migrations | Present (the blog migration was added later, making 3) |
| Frontend | Only a placeholder home page and 3 UI primitives; no admin login and no public site |
| Admin / CRM / lead / appointment APIs | Missing (documented in API_SPEC.md only) |
| Tests | None existed; the earlier "53 auth assertions" were not in the repository |

Everything in the "missing" rows has since been built and tested; see the documents linked above.

## Still-open items

Maintained in `REQUIREMENTS_STATUS.md` (sections B, C and D), including the optional features not built, the dependency
vulnerabilities that need major upgrades (Next 16, Zod 4), mobile performance below the 90 target, and the launch steps only the owner can do.

## Standing notes

- `.env` is gitignored; dev secrets in `.env.example` are placeholders and the API refuses to start in production with them.
- Package and container names still use "apexestates" (cosmetic).
- Seed data references `/uploads/...webp` files that do not exist on disk; the UI shows a graceful fallback.
- The login rate limit is 5 per 15 minutes per address (strict for shared offices).
