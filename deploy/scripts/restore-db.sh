#!/usr/bin/env bash
# Restore a backup. SAFE BY DEFAULT: restores into a NEW scratch database so you can verify the backup
# without touching production.
#   bash deploy/scripts/restore-db.sh /var/backups/apnaproperty/db-daily-YYYYMMDD-HHMMSS.sql.gz
# To replace the LIVE database (destructive, needs MySQL admin rights and typed confirmation):
#   bash deploy/scripts/restore-db.sh <file> --into-production
set -euo pipefail

FILE="${1:-}"; MODE="${2:-}"
[[ -f "$FILE" ]] || { echo "Usage: $0 <backup.sql.gz> [--into-production]" >&2; exit 1; }

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
set -a; . "$ROOT/.env"; set +a
read -r DB_NAME < <(node -e 'console.log(new URL(process.env.DATABASE_URL).pathname.slice(1))')

gzip -t "$FILE" || { echo "Backup file is corrupt." >&2; exit 1; }

if [[ "$MODE" == "--into-production" ]]; then
  echo "THIS WILL ERASE AND REPLACE THE LIVE DATABASE '$DB_NAME' WITH:"
  echo "  $FILE"
  read -r -p "Type the database name ($DB_NAME) to continue: " ANSWER
  [[ "$ANSWER" == "$DB_NAME" ]] || { echo "Aborted."; exit 1; }
  echo "Taking a safety backup of the current state first..."
  bash "$ROOT/deploy/scripts/backup-db.sh" before-restore
  pm2 stop apna-api || true
  TARGET="$DB_NAME"
else
  TARGET="${DB_NAME}_restore_check"
  echo "Restoring into scratch database '$TARGET' (production untouched)."
fi

echo "MySQL admin login needed to create/replace the database (uses socket auth as root):"
sudo mysql -e "DROP DATABASE IF EXISTS \`$TARGET\`; CREATE DATABASE \`$TARGET\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
gzip -dc "$FILE" | sudo mysql "$TARGET"

COUNTS="$(sudo mysql -N -e "SELECT 'properties',COUNT(*) FROM \`$TARGET\`.properties UNION ALL SELECT 'leads',COUNT(*) FROM \`$TARGET\`.leads UNION ALL SELECT 'users',COUNT(*) FROM \`$TARGET\`.users;")"
echo "Restored row counts:"; echo "$COUNTS"

if [[ "$MODE" == "--into-production" ]]; then
  pm2 start apna-api
  echo "Live database replaced. Verify the site, then investigate what caused the restore."
else
  echo "Backup verified. Remove the scratch database when done:  sudo mysql -e 'DROP DATABASE \`$TARGET\`;'"
fi
