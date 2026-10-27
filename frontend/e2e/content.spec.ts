import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { ADMIN, RUN, API, newActor, signIn } from './helpers';

/**
 * Admin-managed content: site settings (hero text, contact details, About/Privacy/Terms) and developments.
 * The test records the original values of every field it touches and restores them at the end.
 */
test.describe.configure({ mode: 'serial' });

const KEYS = ['hero_title', 'whatsapp_number', 'about_title', 'about_content', 'privacy_content', 'terms_content', 'facebook_url'] as const;
const NEW = {
  hero_title: `E2E headline ${RUN} | gold part.`,
  whatsapp_number: '+92 300 7654321',
  about_title: `About E2E ${RUN}`,
  about_content: `## Who we are\n\nE2E test paragraph ${RUN}.\n\n- first point\n- second point`,
  privacy_content: `E2E privacy text ${RUN}.`,
  terms_content: `E2E terms text ${RUN}.`,
  facebook_url: 'https://facebook.com/e2e-agency',
};

let ctx: BrowserContext;
let admin: Page;
let visitor: Page;
const original: Record<string, string> = {};

test.beforeAll(async ({ browser }) => {
  ctx = await newActor(browser, 'content-admin');
  admin = await ctx.newPage();
  visitor = await (await newActor(browser, 'content-visitor')).newPage();
});
test.afterAll(async () => {
  await visitor?.context().close();
  await ctx?.close();
});

const fieldId = (k: string) => `#set-${k}`;
const publicEventually = async (path: string, check: (p: Page) => Promise<void>) => {
  // Public pages are cached up to ~30s by design
  await expect(async () => { await visitor.goto(path); await check(visitor); }).toPass({ timeout: 70_000, intervals: [3000] });
};

test('1. admin opens site settings and records the current values', async () => {
  await signIn(admin, ADMIN);
  await admin.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Site settings' }).click();
  await admin.waitForURL('**/admin/settings');
  await expect(admin.getByRole('heading', { name: 'Site settings' })).toBeVisible();
  for (const k of KEYS) original[k] = await admin.locator(fieldId(k)).inputValue();
  await expect(admin.getByText('No unsaved changes')).toBeVisible();
});

test('2. unsafe or malformed values are rejected with field messages', async () => {
  await admin.locator(fieldId('facebook_url')).fill('javascript:alert(1)');
  await admin.locator(fieldId('whatsapp_number')).fill('not a phone');
  await expect(admin.getByText('2 unsaved changes')).toBeVisible();
  await admin.getByRole('button', { name: 'Save changes' }).click();
  await expect(admin.getByText('Must be a full https:// address')).toBeVisible();
  await expect(admin.getByText(/Enter a valid phone number/)).toBeVisible();
});

test('3. valid settings save', async () => {
  for (const k of KEYS) await admin.locator(fieldId(k)).fill(NEW[k]);
  await admin.getByRole('button', { name: 'Save changes' }).click();
  await expect(admin.getByText(/Settings saved/)).toBeVisible();
  await expect(admin.getByText('No unsaved changes')).toBeVisible();
});

test('4. the public About page shows the text with headings and bullets', async () => {
  await publicEventually('/about', async (p) => {
    await expect(p.getByRole('heading', { level: 1, name: NEW.about_title })).toBeVisible({ timeout: 2000 });
  });
  await expect(visitor.getByRole('heading', { level: 2, name: 'Who we are' })).toBeVisible();
  await expect(visitor.getByText(`E2E test paragraph ${RUN}.`)).toBeVisible();
  await expect(visitor.getByRole('listitem').filter({ hasText: 'second point' })).toBeVisible();
});

test('5. Privacy and Terms pages are live and linked from the footer', async () => {
  await publicEventually('/privacy', async (p) => { await expect(p.getByText(NEW.privacy_content)).toBeVisible({ timeout: 2000 }); });
  await publicEventually('/terms', async (p) => { await expect(p.getByText(NEW.terms_content)).toBeVisible({ timeout: 2000 }); });
  await visitor.goto('/');
  const footer = visitor.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Privacy policy' })).toBeVisible();
  await expect(footer.getByRole('link', { name: /Terms/ })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Facebook' })).toHaveAttribute('href', 'https://facebook.com/e2e-agency');
  await expect(footer.getByRole('link', { name: 'Facebook' })).toHaveAttribute('rel', /noopener/);
});

test('6. homepage headline and contact page use the settings', async () => {
  await visitor.goto('/');
  await expect(visitor.getByRole('heading', { level: 1 })).toContainText(`E2E headline ${RUN}`);
  await expect(visitor.getByRole('heading', { level: 1 }).locator('span')).toHaveText('gold part.');
  await visitor.goto('/contact');
  await expect(visitor.getByRole('link', { name: 'Chat on WhatsApp' })).toHaveAttribute('href', 'https://wa.me/923007654321');
});

test('7. the text is escaped, never rendered as HTML', async () => {
  await admin.goto('/admin/settings');
  await admin.locator(fieldId('about_content')).fill(`<img src=x onerror=window.__pwned=1> <script>window.__pwned=1</script> ${RUN}`);
  await admin.getByRole('button', { name: 'Save changes' }).click();
  await expect(admin.getByText(/Settings saved/)).toBeVisible();
  await publicEventually('/about', async (p) => { await expect(p.getByText(/<script>window.__pwned=1<\/script>/)).toBeVisible({ timeout: 2000 }); });
  expect(await visitor.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  expect(await visitor.locator('main img[src="x"]').count()).toBe(0);
});

test('8. clearing the fields restores the original state (and hides the legal links)', async () => {
  await admin.goto('/admin/settings');
  for (const k of KEYS) await admin.locator(fieldId(k)).fill(original[k]);
  await admin.getByRole('button', { name: 'Save changes' }).click();
  await expect(admin.getByText(/Settings saved/)).toBeVisible();
  if (!original.privacy_content) {
    await publicEventually('/', async (p) => { await expect(p.getByRole('contentinfo').getByRole('link', { name: 'Privacy policy' })).toHaveCount(0, { timeout: 2000 }); });
  }
  if (!original.about_content) {
    await publicEventually('/about', async (p) => { await expect(p.getByText('Information about our team will be published here soon.')).toBeVisible({ timeout: 2000 }); });
  }
});

test('9. staff can still be signed out cleanly', async () => {
  await admin.getByRole('button', { name: 'Sign out' }).click();
  await admin.waitForURL('**/admin/login');
});

test.describe('developments', () => {
  test('list and detail pages show only developments with available properties', async ({ page }) => {
    await page.goto('/developments');
    const cards = page.locator('article');
    await expect(cards.first()).toBeVisible();
    const first = cards.first().getByRole('link').first();
    await first.click();
    await page.waitForURL(/\/developments\/.+/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Available properties' })).toBeVisible();
    expect(await page.locator('article').count()).toBeGreaterThan(0);
  });

  test('unknown development returns the not-found page', async ({ page }) => {
    const res = await page.goto('/developments/does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Development not found' })).toBeVisible();
  });

  test('a new development with no properties is hidden from the public until it has one', async ({ browser }) => {
    const c = await newActor(browser, 'dev-admin');
    const page = await c.newPage();
    await signIn(page, ADMIN);
    await page.goto('/admin/master-data');
    await page.getByRole('tab', { name: 'Developments' }).click();
    const name = `E2E Dev ${RUN}`;
    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Developer (optional)').fill('E2E Developer');
    await page.getByLabel('Banner image URL (optional)').fill('javascript:alert(1)');
    await page.getByRole('button', { name: 'Add' }).click();
    await expect(page.getByText(/Use an https:\/\/ URL or an \/uploads\/ path|Validation failed/).first()).toBeVisible();
    await page.getByLabel('Banner image URL (optional)').fill('');
    await page.getByRole('button', { name: 'Add' }).click();
    const row = page.locator('li', { hasText: name });
    await expect(row).toBeVisible();
    const pub = await (await page.request.get(`${API}/public/developments`)).json();
    expect(pub.data.map((d: { name: string }) => d.name)).not.toContain(name); // no published property yet
    page.once('dialog', (d) => d.accept());
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(page.locator('li', { hasText: name })).toHaveCount(0);
    await c.close();
  });
});
