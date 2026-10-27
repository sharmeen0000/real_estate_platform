#!/usr/bin/env node
/**
 * Runs the Prisma CLI with the repo-root .env loaded, and with safety checks.
 *   node scripts/prisma-env.cjs migrate deploy
 * Why: Prisma only reads a .env next to its own package, but this project keeps ONE .env at the repo root.
 *
 * Safety:
 *  - prints the target (host:port/database, never the password) before every run
 *  - refuses port 3306 on localhost (that is the XAMPP/MariaDB service, which this project must never touch)
 *  - refuses destructive commands (migrate reset, db push, --force-reset) unless ALLOW_DESTRUCTIVE=1
 */
const path = require('path');
const { spawnSync } = require('child_process');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node scripts/prisma-env.cjs <prisma args>   e.g. migrate deploy | migrate status | generate | studio');
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env in the repo root first.');
  process.exit(1);
}

let target;
try {
  const u = new URL(url);
  target = { host: u.hostname, port: u.port || '3306', db: u.pathname.slice(1) };
} catch {
  console.error('DATABASE_URL is not a valid URL.');
  process.exit(1);
}

const local = ['localhost', '127.0.0.1', '::1'].includes(target.host);
if (local && target.port === '3306' && process.env.ALLOW_PORT_3306 !== '1') {
  console.error('Refusing to run: DATABASE_URL points at localhost:3306 (your XAMPP/MariaDB). ApnaProperty uses Docker MySQL on port 3307.');
  process.exit(1);
}

const joined = args.join(' ');
const destructive = /(^|\s)(migrate\s+reset|db\s+push|db\s+execute)(\s|$)|--force-reset|--accept-data-loss/.test(joined);
if (destructive && process.env.ALLOW_DESTRUCTIVE !== '1') {
  console.error(`Refusing destructive command "prisma ${joined}". This can erase data. If you are certain, run it again with ALLOW_DESTRUCTIVE=1.`);
  process.exit(1);
}

console.log(`[prisma] target database: ${target.host}:${target.port}/${target.db}`);
const res = spawnSync('npx', ['prisma', ...args], { stdio: 'inherit', shell: true, env: process.env, cwd: path.resolve(__dirname, '..') });
process.exit(res.status ?? 1);
