# Deployment & Operations Guide — Hostinger VPS

**Status:** prepared and reviewed locally. **Nothing has been deployed.** Scripts have been syntax-checked and the
logic that could be tested locally (production config guard, origin check, backup integrity check, create-admin
refusals, PM2 config loading) was tested. The server-side steps (apt, Nginx, certbot, PM2 startup, MySQL grants)
have **not** been executed on a real VPS; do the first run on a fresh server you can wipe, and treat this guide as
a checklist to verify rather than a guarantee.

Docker is a **local development** convenience only (MySQL on port 3307). Production uses MySQL installed on the VPS.

## 1. Architecture

```
Internet ──443──> Nginx (TLS, rate limits, gzip, /uploads served from disk)
                    ├── /            -> Next.js  127.0.0.1:3000   (PM2: apna-web)
                    ├── /api/        -> Express  127.0.0.1:5000   (PM2: apna-api)
                    └── /uploads/    -> /var/lib/apnaproperty/uploads (outside the release dir)
                  MySQL 8 on 127.0.0.1:3306 (never exposed)
```

One domain serves everything, so the refresh cookie (`Path=/api/v1/auth`, `HttpOnly`, `Secure`, `SameSite=Lax`) works
without cross-site cookies. Files under `deploy/`:

| File | Purpose |
| --- | --- |
| `deploy/.env.production.example` | Production variables template (copy to `/var/www/apnaproperty/.env`, `chmod 600`) |
| `deploy/ecosystem.config.cjs` | PM2 definitions for `apna-api` and `apna-web` |
| `deploy/nginx/apnaproperty.conf` | Nginx site: HTTPS, rate limits, upload limits, caching |
| `deploy/scripts/provision.sh` | One-time server prep (packages, firewall, dirs, log rotation) |
| `deploy/scripts/deploy.sh` | Pull → backup (if migrations changed) → build → migrate → restart → health check → auto-rollback |
| `deploy/scripts/backup-db.sh` / `restore-db.sh` | Backups with integrity check; restore into a scratch DB by default |
| `deploy/scripts/healthcheck.sh` | Whole-stack check for cron/monitors |
| `deploy/cron/apnaproperty.cron` | Daily backup + 5-minute health check |

## 2. Before you start (owner actions — see `OWNER_ACTIONS.md`)

Domain registered; DNS `A` record for `@` and `www` pointing at the VPS IP (allow up to a few hours to propagate);
VPS on Ubuntu 22.04/24.04 with SSH key login; business email decided; real photos and listing data ready.
The app is hard-wired to refuse unsafe production settings (see §4), so you cannot "just try it" with dev defaults.

## 3. Server preparation

```bash
ssh root@YOUR_VPS_IP
git clone <your repo url> /var/www/apnaproperty   # or upload; use a deploy key, never your personal password
sudo bash /var/www/apnaproperty/deploy/scripts/provision.sh
```

`provision.sh` installs Node 22, Nginx, MySQL, certbot, PM2, ufw, fail2ban and automatic security updates; creates the
`apna` user and directories; opens only SSH/80/443; binds MySQL to localhost; configures log rotation.
Also harden SSH yourself: key-only login, `PermitRootLogin no` (after creating a sudo user), and keep a second session open while testing.

### Database

```sql
-- sudo mysql
CREATE DATABASE apnaproperty CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'apna_app'@'127.0.0.1' IDENTIFIED BY '<strong-random-password>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES ON apnaproperty.* TO 'apna_app'@'127.0.0.1';
```

(The app user needs DDL rights only because `prisma migrate deploy` creates/alters tables. It can only touch this database.)

## 4. Configuration

```bash
sudo -iu apna
cd /var/www/apnaproperty
cp deploy/.env.production.example .env && chmod 600 .env
nano .env        # replace every CHANGE_ME
openssl rand -base64 48   # run three times: JWT_SECRET, JWT_REFRESH_SECRET, COOKIE_SECRET (all different)
```

At startup the API **exits with an explanation** if, in production: any secret is shorter than 32 characters, still a
development default, or duplicated; `FRONTEND_URL` is not `https://`; or `DATABASE_URL` points at the local Docker dev
database. `deploy.sh` additionally refuses a `:3307` database.

`NEXT_PUBLIC_*` values are compiled into the frontend, so **changing the domain requires a rebuild** (`FORCE=1 bash deploy/scripts/deploy.sh`).

## 5. First deployment

```bash
# as the apna user in /var/www/apnaproperty
FORCE=1 bash deploy/scripts/deploy.sh main      # installs, builds, applies ALL migrations to the empty DB, starts PM2
pm2 startup systemd                              # run the command it prints (as root) so PM2 survives reboots
pm2 save

# First administrator. NEVER run `npm run db:seed` in production: it creates demo accounts with a known password.
ADMIN_EMAIL=owner@yourdomain.pk ADMIN_NAME="Owner Name" npm run db:create-admin   # password is typed, hidden
```

Then sign in at `https://yourdomain/admin/login` and add categories, locations, amenities (Master data), real
properties with photos, and staff accounts. Nothing is pre-populated.

### Private 404 animations (not in git)

The 404-page artwork lives in `frontend/public/animations/`, which is git-ignored on purpose (see `ANIMATION_ASSETS.md`). Upload it once from your PC:

```bash
scp -r frontend/public/animations user@YOUR_SERVER:/var/www/apnaproperty/frontend/public/
```

Later deploys keep it. Without it the 404 pages still work and show a plain fallback.

### Nginx and HTTPS

```bash
sudo sed -i 's/CHANGE_ME_DOMAIN/yourdomain.pk/g' deploy/nginx/apnaproperty.conf
sudo cp deploy/nginx/apnaproperty.conf /etc/nginx/sites-available/apnaproperty.conf
sudo ln -s /etc/nginx/sites-available/apnaproperty.conf /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
# Certificates must exist before the 443 blocks load: get them first with a temporary HTTP-only config, or:
sudo certbot certonly --webroot -w /var/www/certbot -d yourdomain.pk -d www.yourdomain.pk
sudo nginx -t && sudo systemctl reload nginx
```

(If `nginx -t` fails because the certificate files do not exist yet, comment out the two `listen 443` server blocks,
reload, run certbot, then restore them.) Certbot installs an automatic renewal timer; test it with `sudo certbot renew --dry-run`.

## 6. Routine deploys and rollback

```bash
cd /var/www/apnaproperty && bash deploy/scripts/deploy.sh main
```

The script: records the current commit → `git pull --ff-only` → if migration files changed, **backs up the database
first** → `npm ci`, `prisma generate`, builds API and web → `prisma migrate deploy` (pending migrations only; never
reset, never `db push`) → `pm2 reload` → polls `/api/v1/health/ready` and the web root. If the health check fails it
**checks out the previous commit, rebuilds and restarts**, then exits non-zero.

Migration policy: migrations must be **additive and backward compatible** (new tables/nullable columns) so the previous
code keeps working after an automatic code rollback. For a destructive change, use two releases (stop using the column,
then drop it later) and take a manual backup first. Manual rollback of code to a known-good commit: `git checkout <commit>`, rebuild (`npm ci && npm run build`), then
`pm2 reload deploy/ecosystem.config.cjs`. Restore the database from backup only if data was damaged, never merely to roll back code.

## 7. Backups and restore

`crontab deploy/cron/apnaproperty.cron` (as `apna`) schedules: a daily 02:30 `mysqldump` (single-transaction, gzip,
`chmod 600`, rejected if the dump is incomplete), a weekly uploads archive, 14-day retention, and `pre-deploy`/`before-restore`
backups taken automatically. **Backups on the same server do not protect you from losing the server.** Set `OFFSITE_CMD`
in `.env` (for example an `rclone copy` to a storage bucket or a second machine) and test it.

**Test the restore before you need it** (restores into a scratch database, production untouched):

```bash
bash deploy/scripts/restore-db.sh /var/backups/apnaproperty/db-daily-YYYYMMDD-HHMMSS.sql.gz
```

Replacing the live database requires `--into-production` plus typing the database name, and takes a safety backup first.
Uploaded images are included in the weekly archive; restore with `tar -xzf` into `/var/lib/apnaproperty/`.

## 8. Monitoring and operations

- Health: `bash deploy/scripts/healthcheck.sh https://yourdomain.pk` (cron runs the local version every 5 minutes).
- External uptime monitoring (free tiers exist, e.g. UptimeRobot) pointed at `https://yourdomain.pk/api/v1/health/ready` gives you alerts when the whole server is down.
- Processes: `pm2 status`, `pm2 logs apna-api`, `pm2 monit`; restart policy and memory limits are in the ecosystem file. Logs: `/var/log/apnaproperty/` (rotated daily, 14 days) and `/var/log/nginx/`.
- Error tracking (Sentry etc.) is **not** integrated; it needs an account and an owner decision.
- Updates: `unattended-upgrades` applies security patches; reboot periodically (`pm2 startup` restores the apps).
- Email: until `SMTP_HOST` is set, messages are only logged. Test with a real lead after configuring.

## 9. Security checklist before launch

- [ ] All `CHANGE_ME` values replaced; `.env` mode 600 and owned by `apna`; three different secrets
- [ ] `ufw status` shows only OpenSSH + Nginx; `ss -ltnp` shows 3000/5000/3306 bound to 127.0.0.1
- [ ] HTTPS valid, HTTP redirects, `curl -I https://yourdomain.pk` shows HSTS and security headers
- [ ] Demo seed data **not** loaded; no account with the dev password exists (`DevPassword123!`)
- [ ] First super admin created with a strong unique password; extra staff are agents unless they need admin rights
- [ ] Login lockout works (6 quick wrong passwords → 429), public forms rate limited
- [ ] Backup ran, **restore tested** in a scratch database, off-site copy confirmed
- [ ] `npm audit --omit=dev` reviewed; Node/OS patched
- [ ] Privacy policy and terms pages exist and were reviewed (not yet built — needs owner text)

## 10. Troubleshooting

| Symptom | Check |
| --- | --- |
| API exits immediately | `pm2 logs apna-api --err` — usually the "Unsafe production configuration" list or a bad `DATABASE_URL` |
| 502 from Nginx | `pm2 status`; the app is down or still starting; `bash deploy/scripts/healthcheck.sh` |
| Login works but you are logged out on reload | `FRONTEND_URL`/domain mismatch, or the site is served over HTTP (the cookie is `Secure`) |
| Every visitor gets 429 at once | `trust proxy` only activates when `NODE_ENV=production`; also confirm Nginx passes `X-Forwarded-For` |
| Images missing after deploy | `UPLOAD_DIR` must be `/var/lib/apnaproperty/uploads` (outside the repo) and Nginx `alias` must match |
| Image upload fails with 413 | Nginx `client_max_body_size` for the images location (set to 90m) |
| Changed domain but links are old | `NEXT_PUBLIC_*` are build-time: redeploy with `FORCE=1` |

## 11. Local development (unchanged)

```bash
docker compose up -d                 # MySQL 8 on host port 3307
cp .env.example .env
npm install
npm run db:generate && npm run db:migrate:deploy
npm run db:seed                      # DEV ONLY: demo data and demo users
npm run dev
npm run test:backend && npm run test:e2e
```
