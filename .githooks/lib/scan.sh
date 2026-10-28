#!/usr/bin/env bash
# Shared secret/sensitive-file scanner used by pre-commit and pre-push.
# Source this file, then call:  scan_file <path> <content-command...>
#   <content-command> prints the file content (e.g. `git show :path` or `git show <sha>:path`).
# Sets SCAN_FAILED=1 and prints a reason for every problem found.
# Intentionally conservative: false positives can be resolved by editing the allowlists below (in review),
# never by committing the secret. Last-resort bypass is `git commit --no-verify`, which you should not need.

SCAN_FAILED=0

# 1) File NAMES that must never be committed (templates ending in .example are fine)
BAD_NAMES='(^|/)\.env($|\.)|(^|/)[^/]*\.env$|(^|/)\.npmrc$|(^|/)\.yarnrc\.yml$|\.pem$|\.key$|\.p12$|\.pfx$|\.ppk$|\.jks$|\.keystore$|\.gpg$|(^|/)id_(rsa|dsa|ecdsa|ed25519)|\.dump$|\.bak$|\.sql\.(gz|bz2|zst)$|\.sqlite3?$|(^|/)(credentials|secrets?)\.(json|ya?ml)$|serviceaccount.*\.json$|service-account.*\.json$|-credentials.*\.json$|\.htpasswd$|\.postman_collection\.json$|\.postman_environment\.json$|(^|/)api\.http$|(^|/)\.claude/settings\.local\.json$'
ALLOWED_NAMES='(^|/)\.env\.example$|(^|/)\.env\.[A-Za-z0-9_.-]*\.example$'
# 2) Data-like files that may hold customer/owner personal data or database contents
DATA_NAMES='\.(csv|xlsx|xls|mdb)$|(^|/)(exports|data-import|private|backups?|dumps)/'
# 3) Plain .sql is only allowed as a reviewed migration
SQL_ALLOWED='^database/prisma/migrations/'
# 4) Uploaded media must never be committed
UPLOADS='(^|/)uploads/.+\.(webp|jpe?g|png|gif|avif|heic|pdf)$'
# Private original artwork that is served by the site but must never be stored in the repository
PRIVATE_ASSETS='(^|/)public/animations/'

# Content signatures that are never legitimate in source (checked in every file except this tooling)
STRONG='-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|sk_live_[A-Za-z0-9]{16,}|rk_live_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{35}|eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}'
# Looser signatures: credential assignments with real-looking values (skipped in docs/tests/templates/seed, see below)
LOOSE='(DB_PASSWORD|DB_ROOT_PASSWORD|SMTP_PASS|JWT_SECRET|JWT_REFRESH_SECRET|COOKIE_SECRET|ADMIN_PASSWORD|API_KEY|SECRET_KEY|ACCESS_KEY|PRIVATE_KEY)[[:space:]]*[=:][[:space:]]*["'"'"']?[A-Za-z0-9+/=_.!@#$%^&*-]{12,}|mysql://[^:@/[:space:]]+:[^@[:space:]]{4,}@(([0-9]{1,3}\.){3}[0-9]{1,3}|[A-Za-z0-9.-]+\.[a-z]{2,})'
# Deliberately narrow: bare words like "example" or "replace" are NOT placeholders (they appear in real hostnames and code).
PLACEHOLDER='CHANGE_ME|change_me|replace-with|your[-_ ]password|dev-insecure|YourEmail|process\.env|\.repeat\(|<[a-z_-]+>|xxxx|\$\{'
# Paths where loose patterns are expected (documentation, templates, tests, dev seed, local Docker defaults)
LOOSE_SKIP='^(docs/|README\.md|RULES\.md|\.env\.example|deploy/\.env\.production\.example|docker-compose\.yml|database/seed/|backend/src/__tests__/|frontend/e2e/|\.githooks/)'
# This tooling mentions the patterns on purpose
SELF='^\.githooks/'

_fail() { SCAN_FAILED=1; echo "  ✖ $1" >&2; }

# grep wrapper that FAILS CLOSED: exit 0 = match (prints lines), 1 = no match, anything else = scanner error -> block.
# `-e` is required because some patterns begin with '-' (e.g. "-----BEGIN ... PRIVATE KEY-----").
_find() { # pattern file
  local out rc
  out="$(grep -nE -e "$1" "$2" 2>&1)"; rc=$?
  if [[ $rc -eq 0 ]]; then printf '%s\n' "$out"; return 0; fi
  if [[ $rc -eq 1 ]]; then return 1; fi
  _fail "scanner error while checking $2 ($out) — blocking to be safe"; return 2
}

scan_name() {
  local path="$1"
  if [[ "$path" =~ $ALLOWED_NAMES ]]; then return 0; fi
  if [[ "$path" =~ $BAD_NAMES ]]; then _fail "$path  — sensitive file type (keys, env files, dumps, credentials) must never be committed"; return 1; fi
  if [[ "$path" =~ $DATA_NAMES ]]; then _fail "$path  — data export/backup file (may contain personal data); keep it out of git"; return 1; fi
  if [[ "$path" =~ \.sql$ && ! "$path" =~ $SQL_ALLOWED ]]; then _fail "$path  — only reviewed migrations may be committed as .sql (database dumps are blocked)"; return 1; fi
  if [[ "$path" =~ $UPLOADS ]]; then _fail "$path  — uploaded media must not be committed"; return 1; fi
  if [[ "$path" =~ $PRIVATE_ASSETS ]]; then _fail "$path  — private artwork (public/animations) must never be committed; it is kept out of git on purpose"; return 1; fi
  return 0
}

scan_content() { # path, then command that prints the content
  local path="$1"; shift
  [[ "$path" =~ $SELF ]] && return 0
  local tmp; tmp="$(mktemp)"; "$@" >"$tmp" 2>/dev/null || { rm -f "$tmp"; return 0; }
  # skip binary files and very large generated files
  if ! grep -Iq . "$tmp" 2>/dev/null || [[ "$(wc -c <"$tmp")" -gt 2000000 ]]; then rm -f "$tmp"; return 0; fi
  local hit rc
  hit="$(_find "$STRONG" "$tmp")"; rc=$?
  if [[ $rc -eq 2 ]]; then rm -f "$tmp"; return 1; fi
  if [[ $rc -eq 0 ]]; then _fail "$path  — contains what looks like a secret/token/private key:"; printf '%s\n' "$hit" | head -3 | sed -E 's/(.{0,6})[^ ]{10,}/\1…[redacted]/g; s/^/      /' >&2; rm -f "$tmp"; return 1; fi
  if [[ ! "$path" =~ $LOOSE_SKIP ]]; then
    hit="$(_find "$LOOSE" "$tmp")"; rc=$?
    if [[ $rc -eq 2 ]]; then rm -f "$tmp"; return 1; fi
    if [[ $rc -eq 0 ]]; then
      hit="$(printf '%s\n' "$hit" | grep -vEi -e "$PLACEHOLDER" | head -3 || true)"
      if [[ -n "$hit" ]]; then _fail "$path  — contains a credential-like assignment (use environment variables):"; printf '%s\n' "$hit" | sed -E 's/([=:][[:space:]]*["'"'"']?).{4,}/\1…[redacted]/; s/^/      /' >&2; rm -f "$tmp"; return 1; fi
    fi
  fi
  rm -f "$tmp"; return 0
}

scan_file() { # path, content-command...
  local path="$1"; shift
  scan_name "$path" || return 1
  scan_content "$path" "$@" || return 1
  return 0
}

print_failure_help() {
  cat >&2 <<'EOF'

Blocked: possible secret or sensitive file. Nothing was committed/pushed.
  • Remove the file/secret from the change (git restore --staged <file>), keep real values in .env (which is ignored).
  • If a secret was ever exposed, treat it as compromised and rotate it — deleting it later does not remove it from git history.
  • If this is a genuine false positive, adjust the allowlists in .githooks/lib/scan.sh via a reviewed change.
EOF
}
