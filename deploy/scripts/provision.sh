#!/usr/bin/env bash
# One-time server preparation for Ubuntu 22.04/24.04 (Hostinger VPS). Run as root:  sudo bash deploy/scripts/provision.sh
# REVIEW BEFORE RUNNING. It installs packages and changes firewall rules; it does NOT create the database,
# obtain certificates or deploy the app (see docs/DEPLOYMENT.md for those steps).
set -euo pipefail

APP_USER="${APP_USER:-apna}"
APP_DIR="${APP_DIR:-/var/www/apnaproperty}"

if [[ $EUID -ne 0 ]]; then echo "Run as root (sudo)." >&2; exit 1; fi

echo "==> Base packages"
apt-get update -y
apt-get install -y curl git ca-certificates gnupg ufw fail2ban unattended-upgrades nginx certbot python3-certbot-nginx mysql-server build-essential

echo "==> Node.js 22 LTS"
if ! command -v node >/dev/null || [[ "$(node -v)" != v22* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
npm install -g pm2

echo "==> Application user and directories"
id "$APP_USER" >/dev/null 2>&1 || adduser --system --group --home "/home/$APP_USER" --shell /bin/bash "$APP_USER"
mkdir -p "$APP_DIR" /var/lib/apnaproperty/uploads/properties /var/lib/apnaproperty/uploads/avatars /var/log/apnaproperty /var/backups/apnaproperty /var/www/certbot
chown -R "$APP_USER:$APP_USER" "$APP_DIR" /var/lib/apnaproperty /var/log/apnaproperty
chown "$APP_USER:$APP_USER" /var/backups/apnaproperty && chmod 700 /var/backups/apnaproperty
chmod 750 /var/lib/apnaproperty

echo "==> Firewall: only SSH, HTTP, HTTPS are reachable (MySQL 3306, API 5000, web 3000 stay private)"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "==> MySQL: listen on localhost only"
cat >/etc/mysql/mysql.conf.d/99-apna.cnf <<'EOF'
[mysqld]
bind-address = 127.0.0.1
skip-name-resolve
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
EOF
systemctl restart mysql

echo "==> Automatic security updates and brute-force protection"
dpkg-reconfigure -f noninteractive unattended-upgrades || true
systemctl enable --now fail2ban

echo "==> Log rotation for application logs"
cat >/etc/logrotate.d/apnaproperty <<'EOF'
/var/log/apnaproperty/*.log {
  daily
  rotate 14
  compress
  delaycompress
  missingok
  notifempty
  copytruncate
}
EOF

cat <<EOF

Done. Next (as root, then as $APP_USER) — see docs/DEPLOYMENT.md:
  1. Create the MySQL database + dedicated user.
  2. Clone the repo into $APP_DIR, create .env from deploy/.env.production.example.
  3. Install the Nginx site, obtain the TLS certificate with certbot.
  4. Run deploy/scripts/deploy.sh, then 'pm2 save' and 'pm2 startup systemd'.
  5. Install the backup cron job (deploy/cron/apnaproperty.cron).
EOF
