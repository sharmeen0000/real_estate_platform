#!/usr/bin/env bash
# Database + uploads backup. Usage: bash deploy/scripts/backup-db.sh [label]
# Credentials come from DATABASE_URL in .env, passed to mysqldump through a temporary 0600 option file,
# so the password never appears in the process list or shell history.
# Optional off-server copy: set OFFSITE_CMD in .env, e.g.  OFFSITE_CMD='rclone copy "$FILE" remote:apna-backups/'
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
set -a; . "$ROOT/.env"; set +a

LABEL="${1:-daily}"
DIR="${BACKUP_DIR:-/var/backups/apnaproperty}"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DIR"

# Parse mysql://user:pass@host:port/db
read -r DB_USER DB_PASS DB_HOST DB_PORT DB_NAME < <(node -e '
  const u = new URL(process.env.DATABASE_URL);
  console.log([decodeURIComponent(u.username), decodeURIComponent(u.password), u.hostname, u.port || "3306", u.pathname.slice(1)].join(" "));
')

CNF="$(mktemp)"; trap 'rm -f "$CNF"' EXIT; chmod 600 "$CNF"
printf '[client]\nuser=%s\npassword=%s\nhost=%s\nport=%s\n' "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" >"$CNF"

FILE="$DIR/db-$LABEL-$STAMP.sql.gz"
mysqldump --defaults-extra-file="$CNF" --single-transaction --routines --triggers --no-tablespaces "$DB_NAME" | gzip -9 >"$FILE"
chmod 600 "$FILE"

# Refuse to report success on an empty/truncated dump
[[ "$(gzip -dc "$FILE" | tail -c 200)" == *"Dump completed"* ]] || { echo "Backup looks incomplete: $FILE" >&2; exit 1; }
echo "Database backup: $FILE ($(du -h "$FILE" | cut -f1))"

# Weekly (Sunday) uploads archive
if [[ "$(date +%u)" == "7" && "$LABEL" == "daily" && -d "${UPLOAD_DIR:-}" ]]; then
  tar -czf "$DIR/uploads-$STAMP.tar.gz" -C "$(dirname "$UPLOAD_DIR")" "$(basename "$UPLOAD_DIR")"
  chmod 600 "$DIR/uploads-$STAMP.tar.gz"
  echo "Uploads archive: $DIR/uploads-$STAMP.tar.gz"
fi

if [[ -n "${OFFSITE_CMD:-}" ]]; then eval "$OFFSITE_CMD" && echo "Off-site copy done."; fi

# Retention (pre-deploy backups are kept as long as daily ones)
find "$DIR" -type f \( -name 'db-*.sql.gz' -o -name 'uploads-*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete
