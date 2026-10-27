import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import app from '../app';
import { productionProblems, type ProdConfig } from '../config/production-checks';

const good: ProdConfig = {
  NODE_ENV: 'production',
  JWT_SECRET: 'a'.repeat(40),
  JWT_REFRESH_SECRET: 'b'.repeat(40),
  COOKIE_SECRET: 'c'.repeat(40),
  FRONTEND_URL: 'https://www.example.pk',
  DATABASE_URL: 'mysql://app:pw@127.0.0.1:3306/apna',
};

test('production config: a correct configuration has no problems', () => {
  assert.deepEqual(productionProblems(good), []);
});

test('production config: development environment is never blocked', () => {
  assert.deepEqual(productionProblems({ ...good, NODE_ENV: 'development', JWT_SECRET: 'dev-insecure' }), []);
});

test('production config: rejects dev-default and short secrets', () => {
  assert.equal(productionProblems({ ...good, JWT_SECRET: 'dev-insecure-jwt-secret-replace-in-production-64-characters-min' }).length, 1);
  assert.equal(productionProblems({ ...good, COOKIE_SECRET: 'short' }).length, 1);
});

test('production config: secrets must be distinct', () => {
  const same = 'x'.repeat(40);
  assert.ok(productionProblems({ ...good, JWT_SECRET: same, JWT_REFRESH_SECRET: same }).some((p) => /different/.test(p)));
});

test('production config: requires https frontend and not the local docker database', () => {
  assert.ok(productionProblems({ ...good, FRONTEND_URL: 'http://example.pk' }).some((p) => /https/.test(p)));
  assert.ok(productionProblems({ ...good, DATABASE_URL: 'mysql://u:p@localhost:3307/realestate_db' }).some((p) => /development database/.test(p)));
});

let server: Server;
let base: string;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});
after(() => server.close());

test('CSRF: state-changing request from a foreign Origin is rejected', async () => {
  for (const path of ['/auth/refresh', '/auth/logout', '/public/leads']) {
    const res = await fetch(`${base}${path}`, { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json', 'x-test-client-ip': 'prod-t1' }, body: '{}' });
    assert.equal(res.status, 403, path);
    assert.equal(((await res.json()) as { error: { code: string } }).error.code, 'FORBIDDEN_ORIGIN');
  }
});

test('CSRF: the real frontend origin and origin-less server calls are accepted', async () => {
  const ok = await fetch(`${base}/auth/refresh`, { method: 'POST', headers: { Origin: 'http://localhost:3000', 'x-test-client-ip': 'prod-t2' } });
  assert.equal(ok.status, 401); // reaches the handler (no cookie), not blocked by the origin check
  const noOrigin = await fetch(`${base}/auth/refresh`, { method: 'POST', headers: { 'x-test-client-ip': 'prod-t3' } });
  assert.equal(noOrigin.status, 401);
});

test('GET requests are not subject to the origin check', async () => {
  const res = await fetch(`${base}/health`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(res.status, 200);
});
