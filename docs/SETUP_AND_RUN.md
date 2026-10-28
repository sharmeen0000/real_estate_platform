# ApnaProperty — Setup, Run Commands and Database Guide

Folder: `D:\personal project\realestate` (a monorepo: `frontend/` Next.js, `backend/` Express API, `database/` Prisma + scripts).
Run every command below from the repo root unless it says otherwise. Use **PowerShell or Git Bash**.

## 1. What runs where (ports)

| Service | Address | Notes |
| --- | --- | --- |
| Website (Next.js) | http://localhost:3000 | public site |
| Staff panel | http://localhost:3000/admin/login | admin / agent login |
| API (Express) | http://localhost:5000/api/v1 | health: `/api/v1/health`, database check: `/api/v1/health/ready` |
| **ApnaProperty database** | `localhost:3307` (Docker MySQL 8) | database `realestate_db` |
| XAMPP MariaDB | `localhost:3306` | **NOT used by this project. Never point ApnaProperty at it.** |

## 2. Requirements on your PC

Node.js 22+ (you have v24), npm 10+, Docker Desktop (running), Git. Chrome (for the browser tests).

## 3. First-time setup (new machine or fresh clone)

```powershell
cd "D:\personal project\realestate"
Copy-Item .env.example .env          # then open .env if you want to change anything (dev defaults work as-is)
docker compose up -d                 # starts MySQL in Docker (container: apexestates_mysql)
npm install                          # installs everything; also turns on the secret-scanning git hooks
npm run db:generate                  # builds the Prisma database client
npm run db:migrate:deploy            # creates/updates tables (safe: only applies pending migrations)
npm run db:seed                      # ONLY on an EMPTY database: demo properties, leads and demo staff accounts
```

**Your machine is already set up**: the database already has all 3 migrations and data, so skip the last two lines.
Never run `db:seed` against a database that has real data.

## 4. Everyday run

1. Start **Docker Desktop** and wait until it says "Engine running".
2. ```powershell
   docker compose up -d     # starts MySQL if it is not running (data is kept)
   npm run dev              # starts API (5000) and website (3000) together, with auto-reload
   ```
3. Open http://localhost:3000 . Stop with `Ctrl+C`. Stop the database with `docker compose down` (data is **kept**; never add `-v`).

Run them separately if you prefer: `npm run dev:backend` and `npm run dev:frontend`.

### Demo logins (development database only)

| Role | Email | Password |
| --- | --- | --- |
| Super admin | `superadmin@apnaproperty.com` | `DevPassword123!` |
| Admin | `admin@apnaproperty.com` | `DevPassword123!` |
| Agent | `agent@apnaproperty.com` | `DevPassword123!` |

These exist only because of the seed. **Never create them on a real server.** After 5 wrong logins from one address you are locked out for 15 minutes (restart the API to clear it while developing).

## 5. All commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API + website in development mode |
| `npm run build` | production build of API and website |
| `npm run start --workspace=backend` / `npm run start --workspace=frontend` | run the production builds (build first) |
| `npm run typecheck` | TypeScript check of all three packages |
| `npm run test:backend` | 53 unit/API tests (no database needed) |
| `npm run build:frontend` then `npm run test:e2e` | 110 browser tests in Chrome against the real stack (API + DB must be up; creates labelled "E2E" test data and cleans most of it) |
| `docker compose up -d` / `docker compose down` | start / stop the database container |
| `npm run db:status` | shows which migrations are applied (also prints the target database) |
| `npm run db:migrate:deploy` | applies pending migrations (safe) |
| `npm run db:migrate` | creates a new migration while you change `schema.prisma` (development only) |
| `npm run db:studio` | opens Prisma Studio (a table viewer/editor) at http://localhost:5555 |
| `npm run db:seed` | loads demo data (**empty database only**) |
| `npm run db:create-admin` | creates the first real super admin; set `ADMIN_EMAIL` and `ADMIN_NAME` first, password is typed hidden (use this on a real server instead of the seed) |
| `npm run db:cleanup-test` | **dry run**: lists leftover test records ("E2E…" / "QA…"); add `-- --apply` to delete them |
| `npm run setup:hooks` | re-enables the secret-scanning git hooks |

The database commands go through a safety wrapper: they print `target database: host:port/name`, **refuse port 3306 (XAMPP)**, and refuse `migrate reset` / `db push` unless you deliberately set `ALLOW_DESTRUCTIVE=1`.

## 6. The database in detail

### Connection details (development)

| Setting | Value |
| --- | --- |
| Engine | MySQL 8.0 in Docker (image `mysql:8.0`, container `apexestates_mysql`, restarts automatically) |
| Host / port | `127.0.0.1` / **`3307`** (container port 3306 is mapped to 3307 on your PC) |
| Database | `realestate_db` (plus `realestate_shadow_db`, used by Prisma only while creating migrations) |
| App user / password | `realestate_user` / `realestate_pass` |
| Root user / password | `root` / `apexestates_root_dev_secret` |
| Data volume | Docker volume `apexestates_mysql_data` (survives restarts; deleted only by `docker compose down -v` or manually) |
| Connection string | `mysql://realestate_user:realestate_pass@localhost:3307/realestate_db` (in `.env` as `DATABASE_URL`) |

Those are the defaults from `docker-compose.yml`/`.env.example`; your own `.env` is the final word. They are development-only and public in the repo: **never reuse them on a server.**

### Ways to open the database

1. **Terminal (no install):**
   ```powershell
   docker exec -it apexestates_mysql mysql -u realestate_user -p realestate_db
   ```
   Enter `realestate_pass`. Try `SHOW TABLES;` and `SELECT email, role FROM users;`. Quit with `exit`.
2. **Prisma Studio:** `npm run db:studio` → http://localhost:5555 (browse and edit rows).
3. **A GUI client** (MySQL Workbench, DBeaver, HeidiSQL, TablePlus, VS Code MySQL extension): Host `127.0.0.1`, **Port 3307**, User `realestate_user`, Password `realestate_pass`, Database `realestate_db`. If it connects on 3306 you are looking at XAMPP — change the port.
4. **From code:** the API reads `DATABASE_URL` from the root `.env`.

### Tables (17)

| Table | Holds |
| --- | --- |
| `users` | staff accounts: email, bcrypt password hash, role `SUPER_ADMIN`/`ADMIN`/`AGENT`, active flag |
| `refresh_tokens` | one row per login session (only a SHA-256 hash of the token is stored) |
| `properties` | listings: price, purpose, status (`DRAFT`/`PUBLISHED`/`ARCHIVED`), availability (`AVAILABLE`/`SOLD`/…), size, address, featured flag |
| `property_images` | image files per listing (large/medium/thumb URLs, cover flag, order, caption) |
| `property_categories`, `locations`, `developments`, `amenities`, `property_amenity_mappings` | master data and links |
| `leads` | every inquiry/callback/viewing request with status, priority, assigned agent, follow-up date |
| `lead_activities` | the history of each lead (calls, notes, status changes) |
| `appointments` | viewing requests and their status/time |
| `notifications` | in-app alerts for staff |
| `audit_logs` | who changed what (property status, users, settings) |
| `site_settings` | editable website text: contact details, hero text, About/Privacy/Terms/FAQ |
| `blog_posts` | Insights articles |
| `_prisma_migrations` | which migrations have been applied |

Current migrations: `20261021081809_init_apnaproperty_schema`, `20261021123000_add_refresh_token_sessions`, `20261027120000_add_blog_posts`.

### What is in your database right now

4 staff accounts (3 demo + 1 deactivated `qa.agent@example.com`), 13 properties (4 demo ones are published; the rest are archived/draft test records), 21 leads and 7 appointments (mostly from my test runs), 3 developments, 6 locations, 4 categories, 6 amenities, 5 site settings (demo contact details), 1 blog post (archived test).
To remove the test leftovers safely: `npm run db:cleanup-test` (preview), then `npm run db:cleanup-test -- --apply`. Demo data is not matched.

### Backup and restore (development)

```powershell
# backup (the file stays inside the container, then is copied out; keep it OUTSIDE the repo)
docker exec apexestates_mysql sh -c "mysqldump -u realestate_user -prealestate_pass realestate_db > /tmp/backup.sql"
docker cp apexestates_mysql:/tmp/backup.sql "D:\backups\apna-backup.sql"
```
Restore only into an empty/scratch database. Do not use PowerShell's `>` to save a dump (it writes UTF-16 and breaks the file). `.sql` files other than migrations are blocked from git on purpose. Production backups: see `docs/DEPLOYMENT.md`.

### Changing the database structure

Edit `database/prisma/schema.prisma`, run `npm run db:migrate` (creates a migration file and applies it to your dev database), run `npm run db:generate`, commit the new migration folder. On a server only `npm run db:migrate:deploy` is used. Do **not** use `prisma db push`, and never `migrate reset` on a database with data you care about.

## 7. Troubleshooting

| Problem | Fix |
| --- | --- |
| "Cannot reach the server" / API won't start | Docker Desktop not running, or `docker compose up -d` not run. Check `docker ps` shows `apexestates_mysql (healthy)` |
| `P1001: Can't reach database server` | Wrong port in `.env` (must be 3307) or container stopped |
| Port 3000/5000 already in use | An old server is running. PowerShell: `Get-NetTCPConnection -LocalPort 5000 -State Listen` then `Stop-Process -Id <OwningProcess>` |
| "Too many authentication attempts" | 5 wrong logins; wait 15 minutes or restart the API |
| Images show a placeholder | The demo data points to image files that do not exist; upload real images in the admin |
| Tests fail right after code changes | `npm run build:frontend` first (E2E tests use the production build), then restart `npm run dev` servers or let the tests start their own |
| `npm run db:...` says "Refusing" | The safety wrapper protecting your data; read the message |

For going live on a server see `docs/DEPLOYMENT.md`; for what remains for you to do see `docs/REQUIREMENTS_STATUS.md` and `docs/OWNER_ACTIONS.md`.
