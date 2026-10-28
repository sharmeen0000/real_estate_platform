import { test, expect, request as pwRequest } from '@playwright/test';
import { ADMIN, API, RUN, newActor, signIn } from './helpers';

const SEEDED = '/properties/the-grand-clifton-penthouse';

test.describe('public site', () => {
  test('home renders live listings and a working search form', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('call home');
    await expect(page.getByRole('heading', { name: 'Featured properties' })).toBeVisible();
    await page.getByLabel('City', { exact: true }).selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/\/properties\?.*city=/);
  });

  test('empty search shows a helpful empty state with a reset', async ({ page }) => {
    await page.goto('/properties?minPrice=999999999999');
    await expect(page.getByText('No properties matched your filters.')).toBeVisible();
    await page.getByRole('link', { name: 'Reset filters' }).click();
    await expect(page).toHaveURL(/\/properties$/);
  });

  test('filtered listing URLs are noindex; the base listing is indexable', async ({ request }) => {
    for (const path of ['/properties?city=Lahore', '/properties?page=2', '/blog?page=2']) {
      expect((await request.get(path)).headers()['x-robots-tag'], path).toContain('noindex');
    }
    for (const path of ['/properties', '/blog']) {
      const res = await request.get(path);
      expect(res.headers()['x-robots-tag'], path).toBeUndefined();
      expect(await res.text(), path).not.toMatch(/<meta name="robots" content="noindex/);
    }
  });

  test('listing pages keep title and description inside <head>', async ({ request }) => {
    // Use a plain desktop-browser user agent: that is where metadata used to be streamed into <body>
    const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
    for (const path of ['/properties', '/blog', '/contact', '/properties/the-grand-clifton-penthouse']) {
      const html = await (await request.get(path, { headers: { 'user-agent': BROWSER_UA } })).text();
      const head = html.slice(0, html.indexOf('</head>'));
      expect(head, path).toMatch(/<meta name="description"/);
      expect(head, path).toMatch(/<title>/);
      expect(head, path).toMatch(/<link rel="canonical"/);
    }
  });

  test('unknown property slug shows the not-found page', async ({ page }) => {
    const res = await page.goto('/properties/this-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /Property not found/ })).toBeAttached(); // visually hidden: the animation carries the message
    await expect(page.getByRole('link', { name: 'Browse properties' })).toBeVisible();
  });

  test('sitemap and robots are served; admin is disallowed', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /admin');
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('<loc>');
    expect(sitemap).not.toContain('/admin');
  });

  test('broken images fall back gracefully', async ({ page }) => {
    await page.route('**/uploads/**', (r) => r.abort());
    await page.goto(SEEDED);
    await expect(page.getByRole('img', { name: /image unavailable/ }).first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('inquiry form surfaces a network failure and stays usable', async ({ browser }) => {
    const ctx = await newActor(browser, 'netfail');
    const page = await ctx.newPage();
    await page.goto(SEEDED);
    await page.route('**/api/v1/public/leads', (r) => r.abort());
    const form = page.getByRole('form', { name: 'Send an inquiry' });
    await form.getByLabel('Full name').fill('E2E Offline');
    await form.getByLabel('Email').fill('e2e.offline@example.com');
    await form.getByLabel('Phone / WhatsApp').fill('+923001230000');
    await form.getByLabel('Message').fill('This request should fail to send.');
    await form.getByRole('button', { name: 'Send inquiry' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Cannot reach the server' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Send inquiry' })).toBeEnabled();
    await ctx.close();
  });

  test('duplicate submissions are collapsed into one lead', async () => {
    const api = await pwRequest.newContext({ extraHTTPHeaders: { 'x-test-client-ip': `e2e-${RUN}-dup` } });
    const list = await (await api.get(`${API}/public/properties?limit=1`)).json();
    const body = { propertyId: list.data[0].id, fullName: `E2E Dup ${RUN}`, email: 'e2e.dup@example.com', phone: `+9230${String(parseInt(RUN, 36)).slice(-8).padStart(8, '0')}`, message: 'E2E duplicate submission check' };
    const first = await api.post(`${API}/public/leads`, { data: body });
    const second = await api.post(`${API}/public/leads`, { data: body });
    expect(first.status()).toBe(201);
    expect(second.status()).toBe(200);
    expect((await second.json()).message).toContain('already received');
    expect((await second.json()).data.referenceCode).toBe((await first.json()).data.referenceCode);
    await api.dispose();
  });
});

test.describe('security and sessions', () => {
  test('wrong password shows an error and stays on login', async ({ browser }) => {
    const ctx = await newActor(browser, 'wrongpw');
    const page = await ctx.newPage();
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(ADMIN.email);
    await page.getByLabel('Password').fill('definitely-wrong');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Invalid email or password')).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
    await ctx.close();
  });

  for (const path of ['/admin', '/admin/leads', '/admin/properties/new', '/admin/blog', '/admin/staff']) {
    test(`unauthenticated visit to ${path} redirects to login`, async ({ page }) => {
      await page.goto(path);
      await page.waitForURL('**/admin/login');
    });
  }

  test('tokens are never stored in web storage', async ({ browser }) => {
    const ctx = await newActor(browser, 'storage');
    const page = await ctx.newPage();
    await signIn(page, ADMIN);
    const stored = await page.evaluate(() => JSON.stringify({ l: { ...localStorage }, s: { ...sessionStorage } }));
    expect(stored).not.toMatch(/eyJ|token/i);
    const cookies = await ctx.cookies();
    const refresh = cookies.find((c) => c.name === 'refreshToken');
    expect(refresh?.httpOnly).toBe(true);
    expect(refresh?.path).toBe('/api/v1/auth');
    await ctx.close();
  });

  test('backend outage shows a clear error on login and recovers without reload', async ({ browser }) => {
    const ctx = await newActor(browser, 'outage');
    const page = await ctx.newPage();
    await page.goto('/admin/login');
    await page.route('**/api/v1/auth/login', (r) => r.abort());
    await page.getByLabel('Email').fill(ADMIN.email);
    await page.getByLabel('Password').fill(ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Cannot reach the server')).toBeVisible();
    await page.unroute('**/api/v1/auth/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL('**/admin');
    await ctx.close();
  });

  test('concurrent refresh with one token cannot create two valid sessions', async () => {
    const api = await pwRequest.newContext({ extraHTTPHeaders: { 'x-test-client-ip': `e2e-${RUN}-refresh` } });
    const login = await api.post(`${API}/auth/login`, { data: ADMIN });
    expect(login.status()).toBe(200);
    const cookie = (await login.headersArray()).find((h) => h.name.toLowerCase() === 'set-cookie')!.value.split(';')[0];
    const attempts = await Promise.all([0, 1, 2].map(() => pwRequest.newContext().then((c) => c.post(`${API}/auth/refresh`, { headers: { cookie } }))));
    const ok = attempts.filter((r) => r.status() === 200).length;
    expect(ok).toBeLessThanOrEqual(1);
    await api.dispose();
  });

  test('admin API rejects requests without a valid token', async ({ request }) => {
    for (const p of ['/admin/leads', '/admin/users', '/admin/blog']) {
      expect((await request.get(`${API}${p}`)).status()).toBe(401);
    }
  });
});

test.describe('mobile layout (375px)', () => {
  for (const path of ['/', '/properties', SEEDED, '/blog', '/contact', '/admin/login']) {
    test(`no horizontal overflow on ${path}`, async ({ browser }) => {
      const ctx = await newActor(browser, 'mobile', { mobile: true });
      const page = await ctx.newPage();
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      await ctx.close();
    });
  }

  test('mobile navigation opens, lists links and closes', async ({ browser }) => {
    const ctx = await newActor(browser, 'mobilenav', { mobile: true });
    const page = await ctx.newPage();
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open menu' });
    await toggle.click();
    const nav = page.getByRole('navigation', { name: 'Mobile' });
    await expect(nav.getByRole('link', { name: 'Insights' })).toBeVisible();
    await page.getByRole('button', { name: 'Close menu' }).click();
    await expect(nav).toBeHidden();
    await ctx.close();
  });

  test('admin sidebar works on mobile', async ({ browser }) => {
    const ctx = await newActor(browser, 'mobileadmin', { mobile: true });
    const page = await ctx.newPage();
    await signIn(page, ADMIN);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('link', { name: 'Leads' }).click();
    await page.waitForURL('**/admin/leads');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await ctx.close();
  });
});
