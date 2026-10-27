#!/usr/bin/env bash
# Exit 0 when the whole stack is healthy, non-zero otherwise. Suitable for cron, monitors and the deploy script.
#   bash deploy/scripts/healthcheck.sh [https://your-domain]   # with a URL it also checks the public path through Nginx/TLS
set -u
FAIL=0
check() { # name url
  if curl -fsS -m 10 -o /dev/null "$2"; then echo "OK   $1"; else echo "FAIL $1 ($2)"; FAIL=1; fi
}
check "api ready (database reachable)" "http://127.0.0.1:5000/api/v1/health/ready"
check "web"                              "http://127.0.0.1:3000/"
if [[ -n "${1:-}" ]]; then
  check "public site"  "$1/"
  check "public api"   "$1/api/v1/health"
fi
DISK="$(df --output=pcent / | tail -1 | tr -dc '0-9')"
if [[ "$DISK" -ge 90 ]]; then echo "FAIL disk ${DISK}% full"; FAIL=1; else echo "OK   disk ${DISK}%"; fi
exit $FAIL
