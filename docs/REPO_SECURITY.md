# Keeping Secrets and Business Data Out of GitHub

The repository `origin` is on GitHub, so anything committed and pushed there must be assumed public and permanent:
deleting a file in a later commit does **not** remove it from history. Protection has four layers.

## 1. `.gitignore` (first line of defence)

Never tracked, by design:

| Category | Examples |
| --- | --- |
| Environment / secrets | `.env`, `.env.*`, `*.env` (only `*.example` templates are allowed), `.npmrc`, cloud credentials, `*.pem`, `*.key`, SSH keys (`id_rsa*`, `id_ed25519*`), `*.jks`, `*.keystore`, `.htpasswd` |
| Database contents | `*.sql` (except reviewed migrations under `database/prisma/migrations/` and `docs/proposed-migrations/`), `*.sql.gz`, `*.dump`, `*.bak`, `*.sqlite*`, `backups/`, `dumps/` |
| Personal / business data | `*.csv`, `*.xlsx`, `*.xls`, `exports/`, `data-import/`, `private/` (lead and customer exports contain personal data) |
| Media and build output | `backend/uploads/*` (uploaded property photos), `.next/`, `dist/`, `node_modules/`, `playwright-report/`, `test-results/` |
| API-client files with tokens | `api.http`, `*.postman_collection.json`, `*.postman_environment.json` |
| Local assistant settings | `.claude/settings.local.json` |

Only `*.env.example` templates (`.env.example`, `deploy/.env.production.example`) are committed, and they contain placeholders only.

## 2. Commit-time scanner (`.githooks/pre-commit`)

Scans **staged** files and **blocks the commit** when it finds:
forbidden file types (above); `.sql` outside migrations; uploaded media; and secret signatures in content —
private-key blocks, AWS/GitHub/Slack/Stripe/Google tokens, JWTs, and credential assignments such as
`JWT_SECRET=<real-looking value>` or `mysql://user:password@host`. It fails **closed**: if the scanner itself errors, the commit is blocked.
Docs, templates, the dev seed and tests may contain placeholder-style credentials (allowlist in `.githooks/lib/scan.sh`);
strong signatures (keys, tokens) are blocked everywhere.

## 3. Push-time scanner (`.githooks/pre-push`)

Re-scans every commit that is about to be pushed, so a secret committed with `--no-verify`, or before the hooks were installed, is still caught before it leaves the machine.

**Activation.** Hooks live in `.githooks/` and are enabled per clone by `git config core.hooksPath .githooks`.
`npm install` does this automatically (`prepare` script); run `npm run setup:hooks` to do it manually. A fresh clone that skipped `npm install`
has **no hooks**, so keep layer 4 enabled. Do not use `git commit --no-verify` / `git push --no-verify` to get around a block; fix the cause.

## 4. GitHub-side protection (owner action, free)

On GitHub: repository → **Settings → Code security** → enable **Secret scanning** and **Push protection** (free for public repos;
availability for private repos depends on your plan). Also enable **branch protection** on `master` (require pull request).
This covers pushes from machines without the hooks.

## If a secret is ever committed or pushed

1. **Treat it as compromised and rotate it immediately** (new JWT/cookie secrets, database password, SMTP password, API keys, SSH key). Rotation is the only real fix.
2. Remove it from the repository history (`git filter-repo`) and force-push only after coordinating with everyone who has a clone; rewriting history does not undo exposure that already happened.
3. Change the demo staff passwords if `database/seed/seed.ts` was ever run against a real server, and never reuse the development password (`DevPassword123!`) anywhere real.

## Audit result (2026-10-27)

Scanned all branches' history (`git log --all`): **no `.env` files, keys, tokens, API-client files, uploads or database dumps were ever committed.**
The only credential-like text in history is public development placeholders: the dev JWT defaults in `.env.example` and `environment.ts`, the local Docker MySQL
defaults in `docker-compose.yml` (`realestate_pass`, `apexestates_root_dev_secret`) and the demo seed password. These protect only a database that is not reachable from outside your machine;
they must never be used on a server (the API refuses to start in production with them).
