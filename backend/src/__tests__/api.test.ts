import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';
import app from '../app';
import { env } from '../config/environment';

// These tests never reach the database: each request is rejected before any query runs.
let server: Server;
let base: string;

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});
after(() => server.close());

const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(`${base}${path}`, { ...init, headers: { 'Content-Type': 'application/json', 'x-test-client-ip': `t-${Math.random()}`, ...(init.headers as Record<string, string>) } });
  const body = (await res.json().catch(() => null)) as { success: boolean; error?: { code: string; details?: Record<string, string[]> } } | null;
  return { status: res.status, body };
};

test('health endpoint is public', async () => {
  const r = await call('/health');
  assert.equal(r.status, 200);
  assert.equal(r.body?.success, true);
});

test('unknown route returns JSON 404 envelope', async () => {
  const r = await call('/nope');
  assert.equal(r.status, 404);
  assert.equal(r.body?.error?.code, 'ROUTE_NOT_FOUND');
});

for (const path of ['/admin/leads', '/admin/properties', '/admin/analytics/overview', '/admin/users', '/admin/appointments', '/auth/me']) {
  test(`protected route ${path} rejects missing token`, async () => {
    const r = await call(path);
    assert.equal(r.status, 401);
    assert.equal(r.body?.error?.code, 'UNAUTHORIZED');
  });
}

test('admin route rejects garbage and wrong-secret tokens', async () => {
  assert.equal((await call('/admin/leads', { headers: { Authorization: 'Bearer garbage' } })).status, 401);
  const forged = jwt.sign({ userId: 'x', role: 'SUPER_ADMIN', tokenType: 'access' }, 'attacker-secret');
  assert.equal((await call('/admin/users', { headers: { Authorization: `Bearer ${forged}` } })).status, 401);
});

test('refresh token cannot be used as an access token', async () => {
  const wrongPurpose = jwt.sign({ userId: 'x', role: 'ADMIN', tokenType: 'refresh' }, env.JWT_SECRET);
  assert.equal((await call('/admin/leads', { headers: { Authorization: `Bearer ${wrongPurpose}` } })).status, 401);
});

test('refresh without cookie is rejected', async () => {
  const r = await call('/auth/refresh', { method: 'POST' });
  assert.equal(r.status, 401);
});

test('login validates input shape', async () => {
  const r = await call('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'not-an-email' }) });
  assert.equal(r.status, 400);
  assert.equal(r.body?.error?.code, 'VALIDATION_ERROR');
});

test('public lead form returns field-level validation errors', async () => {
  const r = await call('/public/leads', { method: 'POST', body: JSON.stringify({ fullName: 'x', email: 'bad', phone: '1', message: 'hi' }) });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body?.error?.details ?? {}).sort(), ['email', 'fullName', 'message', 'phone']);
});

test('public lead form rejects filled honeypot', async () => {
  const r = await call('/public/leads', { method: 'POST', body: JSON.stringify({ fullName: 'Spam Bot', email: 'b@b.com', phone: '03001234567', message: 'buy pills now', website: 'x' }) });
  assert.equal(r.status, 400);
});

test('public appointment requires valid date', async () => {
  const r = await call('/public/appointments', { method: 'POST', body: JSON.stringify({ fullName: 'Ali Khan', email: 'a@b.com', phone: '03001234567', scheduledDateTime: 'tomorrow-ish' }) });
  assert.equal(r.status, 400);
});

test('malformed JSON returns 400 not 500', async () => {
  const res = await fetch(`${base}/public/leads`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-test-client-ip': 't-json' }, body: '{bad' });
  assert.equal(res.status, 400);
});

test('public listing rejects out-of-range pagination', async () => {
  assert.equal((await call('/public/properties?limit=9999')).status, 400);
  assert.equal((await call('/public/properties?minPrice=10&maxPrice=1')).status, 400);
});

test('security headers present and no framework banner', async () => {
  const res = await fetch(`${base}/health`);
  assert.ok(res.headers.get('x-content-type-options'));
  assert.equal(res.headers.get('x-powered-by'), null);
});
