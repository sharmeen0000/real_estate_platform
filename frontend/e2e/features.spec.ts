import { test, expect } from '@playwright/test';
import { ADMIN, API, RUN, PNG_1X1, newActor, signIn } from './helpers';

interface Prop { slug: string; title: string; isFeatured: boolean; areaUnit: string; bathrooms: number | null; bedrooms: number | null }

test.describe('listing filters', () => {
  test('keyword search matches title/area and a nonsense keyword shows the empty state', async ({ page }) => {
    await page.goto('/properties?q=Gulberg');
    await expect(page.getByText(/\d+ propert(y|ies) found/)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
    await page.goto(`/properties?q=zzz-no-such-${RUN}`);
    await expect(page.getByText('No properties matched your filters.')).toBeVisible();
  });

  test('size unit, bathrooms and featured filters narrow the results correctly (checked against the API)', async ({ request }) => {
    const all = (await (await request.get(`${API}/public/properties?limit=48`)).json()).data as Prop[];
    const kanal = (await (await request.get(`${API}/public/properties?areaUnit=KANAL&limit=48`)).json()).data as Prop[];
    expect(kanal.length).toBeGreaterThan(0);
    expect(kanal.every((p) => p.areaUnit === 'KANAL')).toBe(true);
    expect(kanal.length).toBeLessThanOrEqual(all.length);
    const feat = (await (await request.get(`${API}/public/properties?featured=true&limit=48`)).json()).data as Prop[];
    expect(feat.length).toBeGreaterThan(0);
    expect(feat.every((p) => p.isFeatured)).toBe(true);
    const baths = (await (await request.get(`${API}/public/properties?bathrooms=4&limit=48`)).json()).data as Prop[];
    expect(baths.every((p) => (p.bathrooms ?? 0) >= 4)).toBe(true);
  });

  test('amenity filter requires ALL selected amenities', async ({ request }) => {
    const amenities = (await (await request.get(`${API}/public/amenities`)).json()).data as { slug: string }[];
    expect(amenities.length).toBeGreaterThan(1);
    const [a, b] = amenities;
    const one = (await (await request.get(`${API}/public/properties?amenities=${a.slug}&limit=48`)).json()).meta.total as number;
    const both = (await (await request.get(`${API}/public/properties?amenities=${a.slug},${b.slug}&limit=48`)).json()).meta.total as number;
    expect(both).toBeLessThanOrEqual(one);
  });

  test('invalid filter values are rejected by the API, not silently ignored', async ({ request }) => {
    expect((await request.get(`${API}/public/properties?featured=maybe`)).status()).toBe(400);
    expect((await request.get(`${API}/public/properties?amenities=BAD%20SLUG!`)).status()).toBe(400);
    expect((await request.get(`${API}/public/properties?q=${'x'.repeat(101)}`)).status()).toBe(400);
  });

  test('"More filters" panel opens by itself when an advanced filter is active and is keyboard operable', async ({ page }) => {
    await page.goto('/properties');
    await expect(page.locator('details').first()).not.toHaveAttribute('open', '');
    await page.getByText('More filters').click();
    await expect(page.getByLabel('Bathrooms (min)')).toBeVisible();
    await page.goto('/properties?bathrooms=3&areaUnit=KANAL');
    await expect(page.locator('details').first()).toHaveAttribute('open', '');
    await expect(page.getByLabel('Size unit')).toHaveValue('KANAL');
  });

  test('applying filters through the form puts them in a shareable URL', async ({ page }) => {
    await page.goto('/properties');
    await page.getByLabel('Keyword').fill('Lahore');
    await page.getByText('More filters').click();
    await page.getByLabel('Size unit').selectOption('KANAL');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page).toHaveURL(/q=Lahore/);
    await expect(page).toHaveURL(/areaUnit=KANAL/);
  });
});

test.describe('property page and home page', () => {
  test('share copies the link and the map link opens OpenStreetMap safely', async ({ browser }) => {
    const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    await page.goto('/properties/the-grand-clifton-penthouse');
    const map = page.getByRole('link', { name: /View on map/ });
    await expect(map).toHaveAttribute('href', /^https:\/\/www\.openstreetmap\.org\//);
    await expect(map).toHaveAttribute('rel', /noopener/);
    await expect(map).toHaveAttribute('target', '_blank');
    await page.getByRole('button', { name: 'Share' }).click();
    await expect(page.getByText('Link copied').first()).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/properties/the-grand-clifton-penthouse');
    await ctx.close();
  });

  test('home shows real city, development and WebSite data', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Explore by city' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'New developments' })).toBeVisible();
    const types = await page.locator('script[type="application/ld+json"]').allInnerTexts();
    expect(types.some((t) => t.includes('"@type":"WebSite"') && t.includes('SearchAction'))).toBe(true);
    await page.getByRole('link', { name: /propert(y|ies)$/ }).first().click();
    await expect(page).toHaveURL(/\/properties\?city=/);
  });
});

test.describe('admin features', () => {
  test.describe.configure({ mode: 'serial' });

  test('FAQ: written in settings, shown publicly with matching FAQPage data, then removed', async ({ browser }) => {
    test.setTimeout(240_000);
    const c = await newActor(browser, 'feat-faq');
    const admin = await c.newPage();
    const visitor = await (await newActor(browser, 'feat-faq-v')).newPage();
    await signIn(admin, ADMIN);
    await admin.goto('/admin/settings');
    const original = await admin.locator('#set-faq_content').inputValue();
    const q = `How long does a viewing take ${RUN}?`;
    await admin.locator('#set-faq_content').fill(`## ${q}\nUsually about 30 minutes.\n\n## Second question?\nSecond answer.`);
    await admin.getByRole('button', { name: 'Save changes' }).click();
    await expect(admin.getByText(/Settings saved/)).toBeVisible();
    await expect(async () => {
      await visitor.goto('/faq');
      await expect(visitor.getByText(q)).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 70_000, intervals: [3000] });
    await visitor.getByText(q).click();
    await expect(visitor.getByText('Usually about 30 minutes.')).toBeVisible();
    const ld = (await visitor.locator('script[type="application/ld+json"]').allInnerTexts()).join('');
    expect(ld).toContain('FAQPage');
    expect(ld).toContain(q);
    await expect(visitor.getByRole('contentinfo').getByRole('link', { name: 'FAQ' })).toBeVisible();
    // restore
    await admin.locator('#set-faq_content').fill(original);
    await admin.getByRole('button', { name: 'Save changes' }).click();
    await expect(admin.getByText(/Settings saved/)).toBeVisible();
    await c.close();
    await visitor.context().close();
  });

  test('dashboard date range requests the filtered metrics', async ({ browser }) => {
    const c = await newActor(browser, 'feat-dash');
    const page = await c.newPage();
    await signIn(page, ADMIN);
    const filtered = page.waitForResponse((r) => r.url().includes('/analytics/overview') && r.url().includes('days=7'));
    await page.getByLabel('Date range for lead metrics').selectOption('7');
    expect((await filtered).status()).toBe(200);
    await expect(page.getByText('Lead and activity figures: last 7 days')).toBeVisible();
    await page.getByLabel('Date range for lead metrics').selectOption('');
    await expect(page.getByText('Lead and activity figures: all time')).toBeVisible();
    await c.close();
  });

  test('image alt text persists and images can be reordered', async ({ browser }) => {
    test.setTimeout(180_000);
    const c = await newActor(browser, 'feat-img');
    const page = await c.newPage();
    await signIn(page, ADMIN);
    await page.goto('/admin/properties/new');
    await page.getByLabel('Title').fill(`E2E Images ${RUN}`);
    await page.getByLabel('Description').fill('Automated E2E image ordering test. Safe to archive. Created by Playwright.');
    await page.getByLabel('Price (PKR)').fill('15000000');
    await page.getByLabel('Category').selectOption({ index: 1 });
    await page.getByLabel('Location').selectOption({ index: 1 });
    await page.getByLabel('Area size').fill('5');
    await page.getByLabel('Street address').fill('E2E Street 2');
    await page.getByRole('button', { name: 'Create draft' }).click();
    await page.waitForURL(/\/admin\/properties\/[0-9a-f-]{36}$/);
    const url = page.url();

    await page.locator('#image-upload').setInputFiles([
      { name: 'one.png', mimeType: 'image/png', buffer: PNG_1X1 },
      { name: 'two.png', mimeType: 'image/png', buffer: PNG_1X1 },
    ]);
    const boxes = page.getByLabel('Image description (alt text)');
    await expect(boxes).toHaveCount(2);

    await boxes.nth(1).fill('Second photo shows the garden');
    await boxes.nth(1).blur();
    await expect(page.getByText('Description saved')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Image description (alt text)').nth(1)).toHaveValue('Second photo shows the garden');

    // Move the second image earlier: its description should now be first
    await page.getByRole('button', { name: 'Move image earlier' }).nth(1).click();
    await expect(page.getByText('Image order updated')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Image description (alt text)').first()).toHaveValue('Second photo shows the garden');

    // cleanup: archive the property
    page.once('dialog', (d) => d.accept());
    await page.goto(url);
    await page.getByRole('button', { name: 'Archive' }).click();
    await expect(page.getByText('Archived', { exact: true })).toBeVisible();
    await c.close();
  });
});
