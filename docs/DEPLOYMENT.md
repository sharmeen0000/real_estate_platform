# Deployment & Production Operations Guide (DEPLOYMENT.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Target Environment:** Hostinger KVM VPS / Ubuntu 22.04 or 24.04 LTS Linux Server  
**Supported Runtimes:** Node.js v20+ / v24+ (Node.js v24.14.0 verified), MySQL 8.0+, Nginx 1.18+  

---

### 1. Environment Variables Configuration

Create a secure `.env` file in the project root or configure these in the server environment:

```ini
# ==============================================================================
# GLOBAL & SERVER CONFIGURATION
# ==============================================================================
NODE_ENV=production
PORT=5000
FRONTEND_PORT=3000
FRONTEND_URL=https://yourdomain.com
API_BASE_URL=https://yourdomain.com/api/v1

# ==============================================================================
# DATABASE (MySQL 8.0+)
# ==============================================================================
# Format: mysql://USER:PASSWORD@HOST:PORT/DATABASE
DATABASE_URL="mysql://realestate_user:StrongPasswordHere123!@localhost:3306/realestate_db"

# ==============================================================================
# SECURITY & AUTHENTICATION
# ==============================================================================
# Generate with: openssl rand -base64 48
JWT_SECRET="replace-with-ultra-secure-random-string-at-least-64-chars"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="replace-with-another-ultra-secure-random-string"
JWT_REFRESH_EXPIRES_IN="7d"
COOKIE_SECRET="replace-with-secure-cookie-signing-secret"

# ==============================================================================
# MEDIA STORAGE (Local vs Cloud Object Storage)
# ==============================================================================
STORAGE_DRIVER=local
UPLOAD_DIR="./uploads"
# Optional S3/Cloudflare R2/DigitalOcean Spaces:
# STORAGE_DRIVER=s3
# S3_BUCKET_NAME=apnaproperty-media
# S3_REGION=us-east-1
# S3_ACCESS_KEY_ID=
# S3_SECRET_ACCESS_KEY=
# S3_ENDPOINT=

# ==============================================================================
# EMAIL NOTIFICATIONS (SMTP Transporter)
# ==============================================================================
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=inquiries@yourdomain.com
SMTP_PASS="YourEmailPasswordHere"
EMAIL_FROM_NAME="ApnaProperty Inquiries"
EMAIL_FROM_ADDRESS=inquiries@yourdomain.com
ADMIN_NOTIFICATION_EMAIL=admin@yourdomain.com

# ==============================================================================
# RATE LIMITING & SECURITY LIMITS
# ==============================================================================
RATE_LIMIT_WINDOW_MS=900000 # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
LEAD_RATE_LIMIT_MAX=5
```

---

### 2. Local Development Setup

#### 2.1 Docker Compose for Local MySQL 8
As approved in the project decisions, local development utilizes Docker Compose to run a standardized MySQL 8 instance with a persistent named volume:

```yaml
# docker-compose.yml
services:
  mysql:
    image: mysql:8.0
    container_name: apexestates_mysql
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD:-apexestates_root_dev_secret}
      MYSQL_DATABASE: ${DB_NAME:-realestate_db}
      MYSQL_USER: ${DB_USER:-realestate_user}
      MYSQL_PASSWORD: ${DB_PASSWORD:-apexestates_dev_secret_pass}
    ports:
      - "${DB_PORT:-3307}:3306"
    volumes:
      - mysql_data:/var/lib/mysql

volumes:
  mysql_data:
```

#### 2.2 Local Execution Steps
```bash
# 1. Clone repository
git clone <repo-url>
cd realestate

# 2. Configure environment variables
cp .env.example .env
# Default DATABASE_URL="mysql://realestate_user:realestate_pass@localhost:3307/realestate_db"

# 3. Start local MySQL 8 container with persistent volume
docker compose up -d

# 4. Install all dependencies across workspaces (Phase 02)
npm install

# 5. Run Prisma database migrations & seed initial catalog
cd database
npx prisma migrate dev --name init_schema
npx prisma db seed
cd ..

# 6. Start development servers concurrently
npm run dev
# Express API runs on: http://localhost:5000
# Next.js Frontend runs on: http://localhost:3000
```

---

### 3. Production Deployment on Hostinger VPS

#### 3.1 Initial Server Provisioning (Ubuntu Linux)
Connect via SSH to your Hostinger VPS and install Node.js, MySQL, and Nginx:

```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# Install Node.js (via NodeSource v20 LTS or v22)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs build-essential git nginx ufw

# Verify Node & NPM versions
node -v
npm -v

# Install PM2 Process Manager globally
sudo npm install -g pm2
```

#### 3.2 MySQL 8.0 Database Setup
```bash
# Install MySQL Server
sudo apt install -y mysql-server
sudo mysql_secure_installation

# Create Database and Dedicated User
sudo mysql -u root -p
```
Inside MySQL prompt:
```sql
CREATE DATABASE realestate_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'realestate_user'@'localhost' IDENTIFIED BY 'StrongPasswordHere123!';
GRANT ALL PRIVILEGES ON realestate_db.* TO 'realestate_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

#### 3.3 Application Deployment & Build
```bash
# Clone to /var/www/
sudo mkdir -p /var/www/realestate
sudo chown -R $USER:$USER /var/www/realestate
cd /var/www/realestate
git clone <repo-url> .

# Install dependencies and build
npm install
npm run build

# Apply production database migrations
cd database
npx prisma migrate deploy
cd ..
```

---

### 4. Process Management with PM2 (`ecosystem.config.js`)

Create `ecosystem.config.js` in the project root:

```javascript
module.exports = {
  apps: [
    {
      name: 'realestate-backend',
      script: './backend/dist/app.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
    },
    {
      name: 'realestate-frontend',
      script: 'node_modules/next/dist/bin/next',
      args: 'start ./frontend -p 3000',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
```

Launch applications:
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

### 5. Nginx Reverse Proxy & SSL Configuration

Create `/etc/nginx/sites-available/realestate.conf`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Gzip Compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript model/gltf-binary;

    # Client upload size limit (for high-res property images)
    client_max_body_size 25M;

    # Express API Reverse Proxy
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static Media Uploads Direct Cache
    location /uploads/ {
        alias /var/www/realestate/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
        try_files $uri =404;
    }

    # Next.js Frontend Server Reverse Proxy
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable site and configure SSL via Let's Encrypt Certbot:
```bash
sudo ln -s /etc/nginx/sites-available/realestate.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Install Certbot and enable HTTPS
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

### 6. Automated Backup Strategy

Create `/var/www/realestate/database/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/realestate_db"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DB_NAME="realestate_db"
DB_USER="realestate_user"
DB_PASS="StrongPasswordHere123!"

mkdir -p $BACKUP_DIR
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME | gzip > $BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz

# Delete backups older than 14 days
find $BACKUP_DIR -type f -name "*.sql.gz" -mtime +14 -delete
```

Set executable and schedule via cron (`crontab -e`):
```cron
# Run daily database backup at 2:30 AM
30 2 * * * /bin/bash /var/www/realestate/database/backup.sh > /dev/null 2>&1
```
