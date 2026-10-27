/**
 * PM2 process definitions. Start with:  pm2 start deploy/ecosystem.config.cjs
 * The repo-root .env is loaded here so the Next.js server sees API_INTERNAL_URL etc.
 * (the API also loads the same file itself).
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const root = path.resolve(__dirname, '..');
const logDir = process.env.PM2_LOG_DIR || '/var/log/apnaproperty';

module.exports = {
  apps: [
    {
      name: 'apna-api',
      cwd: path.join(root, 'backend'),
      script: 'dist/server.js',
      exec_mode: 'fork',
      instances: 1,
      env: { NODE_ENV: 'production' },
      max_memory_restart: '600M',
      autorestart: true,
      min_uptime: '10s',
      max_restarts: 10,
      restart_delay: 3000,
      kill_timeout: 8000, // lets the API finish in-flight requests and disconnect from MySQL
      out_file: path.join(logDir, 'api.out.log'),
      error_file: path.join(logDir, 'api.err.log'),
      merge_logs: true,
      time: true,
    },
    {
      name: 'apna-web',
      cwd: path.join(root, 'frontend'),
      // npm workspaces hoist `next` to the repo root, so resolve it instead of hard-coding a path
      script: require.resolve('next/dist/bin/next', { paths: [path.join(root, 'frontend')] }),
      args: 'start -p 3000 -H 127.0.0.1',
      exec_mode: 'fork',
      instances: 1,
      env: { NODE_ENV: 'production' },
      max_memory_restart: '700M',
      autorestart: true,
      min_uptime: '10s',
      max_restarts: 10,
      restart_delay: 3000,
      out_file: path.join(logDir, 'web.out.log'),
      error_file: path.join(logDir, 'web.err.log'),
      merge_logs: true,
      time: true,
    },
  ],
};
