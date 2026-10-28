#!/usr/bin/env bash
# Deploy the current branch on the server, run as the app user from the repo root:
#   bash deploy/scripts/deploy.sh [branch]
#
# Safety:
#  - takes a database backup BEFORE applying migrations
#  - applies only pending migrations with `prisma migrate deploy` (never reset / db push)
#  - builds first, restarts only if the build succeeds
#  - checks /health/ready after restart and automatically rolls the CODE back to the previous commit on failure
#  - uploads live outside the repo and are never touched
set -euo pipefail

BRANCH="${1:-main}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

[[ -f .env ]] || { echo "Missing $ROOT/.env (copy deploy/.env.production.example)." >&2; exit 1; }
set -a; . ./.env; set +a
[[ "${NODE_ENV:-}" == "production" ]] || { echo "NODE_ENV must be production in .env" >&2; exit 1; }
[[ "${DATABASE_URL:-}" != *":3307/"* ]] || { echo "Refusing: DATABASE_URL points at the local Docker dev database." >&2; exit 1; }

# The 404-page artwork is private and deliberately NOT in git: it must be uploaded to the server once (see docs/ANIMATION_ASSETS.md).
# `git pull` never touches it, so a normal deploy keeps it. Without it the pages still work (plain fallback) but look plain.
if [[ ! -f frontend/public/animations/page-404.webm || ! -f frontend/public/animations/property-404-desktop.webm ]]; then
  echo "WARNING: private 404 animations are not installed in frontend/public/animations/ (pages will use the plain fallback)." >&2
fi

PREV="$(git rev-parse HEAD)"
echo "==> Current release: $PREV"

build() {
  echo "==> Installing dependencies"
  npm ci
  echo "==> Prisma client"
  npx --workspace=database prisma generate
  echo "==> Building API"
  npm run build --workspace=backend
  echo "==> Building web (NEXT_PUBLIC_* values are baked in here)"
  npm run build --workspace=frontend
}

health() {
  for _ in $(seq 1 20); do
    if curl -fsS -m 5 http://127.0.0.1:5000/api/v1/health/ready >/dev/null && curl -fsS -m 10 -o /dev/null http://127.0.0.1:3000/; then
      return 0
    fi
    sleep 3
  done
  return 1
}

restart() {
  if pm2 describe apna-api >/dev/null 2>&1; then
    pm2 reload deploy/ecosystem.config.cjs --update-env
  else
    pm2 start deploy/ecosystem.config.cjs
  fi
  pm2 save
}

echo "==> Fetching $BRANCH"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"
NEW="$(git rev-parse HEAD)"

if [[ "$NEW" == "$PREV" && "${FORCE:-0}" != "1" ]]; then echo "Already at $NEW. Set FORCE=1 to redeploy."; exit 0; fi

PENDING="$(git diff --name-only "$PREV" "$NEW" -- database/prisma/migrations | head -1 || true)"
if [[ -n "$PENDING" ]]; then
  echo "==> Migrations changed: backing up the database first"
  bash deploy/scripts/backup-db.sh pre-deploy
fi

build

if [[ -n "$PENDING" ]]; then
  echo "==> Applying pending migrations (additive only; never reset)"
  npx --workspace=database prisma migrate deploy
fi

restart

echo "==> Health check"
if health; then
  echo "Deployed $NEW successfully."
  exit 0
fi

echo "!! Health check failed. Rolling code back to $PREV" >&2
git checkout "$PREV"
build
restart
if health; then
  echo "Rolled back to $PREV. The new release ($NEW) is NOT live. Check: pm2 logs" >&2
else
  echo "!! Rollback also unhealthy. Investigate immediately: pm2 logs / journalctl -u nginx" >&2
fi
if [[ -n "$PENDING" ]]; then
  echo "NOTE: migrations from $NEW were already applied. They are additive by policy, so the old code keeps working."
  echo "      A pre-deploy backup exists in /var/backups/apnaproperty if a database restore is ever needed."
fi
exit 1
