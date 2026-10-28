import { test, expect, type Page } from '@playwright/test';
import { newActor } from './helpers';

const PAGE_404 = '/does-not-exist-e2e';
const PROPERTY_404 = '/properties/not-a-real-listing-e2e';

const videoState = (page: Page) =>
  page.evaluate(() => {
    const v = document.querySelector('video');
    return v ? { playing: !v.paused && v.currentTime > 0, src: v.currentSrc.split('/').pop(), w: v.getBoundingClientRect().width, h: v.getBoundingClientRect().height } : null;
  });

const waitPlaying = (page: Page) =>
  page.waitForFunction(() => { const v = document.querySelector('video'); return !!v && !v.paused && v.currentTime > 0.3; }, null, { timeout: 20_000 });

test.describe('404 page (general)', () => {
  test('returns 404 with the message, poster and a playing video', async ({ page }) => {
    const res = await page.goto(PAGE_404);
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.locator('picture img')).toBeVisible();
    await waitPlaying(page);
    expect((await videoState(page))?.src).toBe('page-404.webm');
  });

  test('first paint does not depend on JavaScript: the poster and text are in the server HTML', async ({ request }) => {
    const html = await (await request.get(PAGE_404)).text();
    expect(html).toContain('/animations/page-404-poster.webp');
    expect(html).toContain('Page not found');
    expect(html).not.toContain('<video'); // video is attached only after hydration, so it never blocks first paint
  });

  test('offers webm first and mp4 as the fallback for older Safari/iOS', async ({ page }) => {
    await page.goto(PAGE_404);
    await page.waitForSelector('video');
    const types = await page.$$eval('video source', (s) => s.map((x) => `${x.getAttribute('type')}`));
    expect(types).toEqual(['video/webm', 'video/mp4']);
  });

  test('pause / play control works and is labelled', async ({ page }) => {
    await page.goto(PAGE_404);
    await waitPlaying(page);
    await page.getByRole('button', { name: 'Pause background animation' }).click();
    await expect(page.getByRole('button', { name: 'Play background animation' })).toBeVisible();
    await expect.poll(async () => (await videoState(page))?.playing).toBe(false);
    await page.getByRole('button', { name: 'Play background animation' }).click();
    await expect.poll(async () => (await videoState(page))?.playing).toBe(true);
  });

  test('reduced-motion users get the still poster and can opt in', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(PAGE_404);
    await expect(page.getByRole('button', { name: 'Play background animation' })).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await page.locator('video').count()).toBe(0); // nothing downloaded or playing
    await page.getByRole('button', { name: 'Play background animation' }).click();
    await waitPlaying(page);
    await ctx.close();
  });

  test('data-saver users get the poster only', async ({ browser }) => {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } }));
    const page = await ctx.newPage();
    await page.goto(PAGE_404);
    await expect(page.getByRole('button', { name: 'Play background animation' })).toBeVisible();
    await page.waitForTimeout(800);
    expect(await page.locator('video').count()).toBe(0);
    await ctx.close();
  });

  test('actions work', async ({ page }) => {
    await page.goto(PAGE_404);
    await page.getByRole('link', { name: 'Browse properties' }).click();
    await expect(page).toHaveURL(/\/properties$/);
    await page.goto(PAGE_404);
    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/localhost:3000\/$/);
  });

  test('uses the whole screen height and never scrolls sideways at any size', async ({ browser }) => {
    for (const [w, h] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]] as const) {
      const ctx = await newActor(browser, `nf-${w}x${h}`, {});
      const page = await ctx.newPage();
      await page.setViewportSize({ width: w, height: h });
      await page.goto(PAGE_404);
      const m = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, main: document.querySelector('main')!.getBoundingClientRect().height, vh: innerHeight }));
      expect(m.over, `${w}x${h} horizontal overflow`).toBeLessThanOrEqual(0);
      expect(m.main, `${w}x${h} fills the screen`).toBeGreaterThanOrEqual(m.vh - 1);
      await ctx.close();
    }
  });
});

test.describe('property not-found page', () => {
  test('returns 404 with an accessible heading and the two actions', async ({ page }) => {
    const res = await page.goto(PROPERTY_404);
    expect(res?.status()).toBe(404);
    // The heading is visually hidden (the video already says what is happening) but present for screen readers and search engines
    await expect(page.getByRole('heading', { level: 1, name: /Property not found/ })).toBeAttached();
    await expect(page.getByRole('link', { name: 'Browse properties' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
  });

  test('adds no repeated text or search box on top of the animation', async ({ page }) => {
    await page.goto(PROPERTY_404);
    await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
    const section = page.locator('section[aria-labelledby="nf-title"]');
    expect(await section.locator('input').count()).toBe(0);                 // the video shows its own "Searching property..." bar
    expect(await section.locator('p').count()).toBe(0);                     // no visible paragraph copy
    // Visible text only: the screen-reader-only heading (class sr-only) is deliberately excluded
    const result = await section.evaluate((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.sr-only').forEach((n) => n.remove());
      const buttons = [...clone.querySelectorAll('a')].map((a) => (a.textContent ?? '').trim());
      clone.querySelectorAll('a').forEach((n) => n.remove());
      return { buttons, leftover: (clone.textContent ?? '').replace(/\s+/g, ' ').trim() };
    });
    expect(result.buttons).toEqual(['Browse properties', 'Back to home']);
    expect(result.leftover).toBe('');                                       // nothing else visible: no message, no second search bar
  });

  test('desktop: 16:9 video fills the full width under the header', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(PROPERTY_404);
    await waitPlaying(page);
    const v = await videoState(page);
    expect(v?.src).toBe('property-404-desktop.webm');
    expect(Math.round(v!.w)).toBe(1440);
    expect(Math.round(v!.h)).toBeGreaterThanOrEqual(900 - 64 - 2); // viewport minus the 4rem header
  });

  test('phone (portrait): the portrait video is chosen and fills the width', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(PROPERTY_404);
    await waitPlaying(page);
    const v = await videoState(page);
    expect(v?.src).toBe('property-404-mobile.webm');
    expect(Math.round(v!.w)).toBe(375);
    await ctx.close();
  });

  test('rotating the device switches to the matching video', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(PROPERTY_404);
    await waitPlaying(page);
    expect((await videoState(page))?.src).toBe('property-404-mobile.webm');
    await page.setViewportSize({ width: 812, height: 375 });
    await expect.poll(async () => (await videoState(page))?.src, { timeout: 15_000 }).toBe('property-404-desktop.webm');
    await ctx.close();
  });

  test('the message panel stays on screen and nothing overflows (320px to 1920px)', async ({ browser }) => {
    for (const [w, h] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1280, 720], [1920, 1080]] as const) {
      const ctx = await newActor(browser, `pnf-${w}x${h}`, {});
      const page = await ctx.newPage();
      await page.setViewportSize({ width: w, height: h });
      await page.goto(PROPERTY_404);
      await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
      const m = await page.evaluate(() => {
        const links = [...document.querySelectorAll('section[aria-labelledby="nf-title"] a')].map((a) => a.getBoundingClientRect());
        return {
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          bottom: Math.max(...links.map((r) => r.bottom)),
          right: Math.max(...links.map((r) => r.right)),
          left: Math.min(...links.map((r) => r.left)),
          vw: innerWidth,
          vh: innerHeight,
        };
      });
      expect(m.over, `${w}x${h} overflow`).toBeLessThanOrEqual(0);
      expect(m.bottom, `${w}x${h} buttons inside the screen`).toBeLessThanOrEqual(m.vh);
      expect(m.left, `${w}x${h} buttons not cut off on the left`).toBeGreaterThanOrEqual(0);
      expect(m.right, `${w}x${h} buttons not cut off on the right`).toBeLessThanOrEqual(m.vw);
      await ctx.close();
    }
  });

  test('the actions lead to the listing and the home page', async ({ page }) => {
    await page.goto(PROPERTY_404);
    await page.getByRole('link', { name: 'Browse properties' }).click();
    await expect(page).toHaveURL(/\/properties$/);
    await page.goto(PROPERTY_404);
    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/localhost:3000\/$/);
  });

  test('the pause control is reachable by keyboard', async ({ page }) => {
    await page.goto(PROPERTY_404);
    await waitPlaying(page);
    const btn = page.getByRole('button', { name: 'Pause background animation' });
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Play background animation' })).toBeVisible();
  });
});

test.describe('private artwork: pages still work when the files are not installed', () => {
  // Simulates a fresh clone or a server that has not received the private files yet
  test('general 404 shows a plain 404 numeral and keeps its text and buttons', async ({ page }) => {
    await page.route('**/animations/**', (r) => r.fulfill({ status: 404, body: 'missing' }));
    const res = await page.goto(PAGE_404);
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
    await expect(page.getByText('404', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /background animation/ })).toHaveCount(0); // no useless pause button
    expect(await page.locator('video').count()).toBe(0);
  });

  test('property page shows a visible message instead of a blank screen', async ({ page }) => {
    await page.route('**/animations/**', (r) => r.fulfill({ status: 404, body: 'missing' }));
    await page.goto(PROPERTY_404);
    await expect(page.getByText('This listing may have been sold, rented or removed.', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Browse properties' })).toBeVisible();
    expect(await page.locator('video').count()).toBe(0);
  });
});

test.describe('media files are light and served correctly', () => {
  const BUDGETS: Record<string, number> = {
    'page-404.webm': 300_000,          // replaces a 1.37 MB GIF
    'page-404.mp4': 320_000,
    'page-404-poster.webp': 30_000,
    'property-404-desktop.webm': 1_400_000,
    'property-404-mobile.webm': 1_300_000,
    'property-404-desktop.mp4': 1_100_000,
    'property-404-mobile.mp4': 1_100_000,
    'property-404-desktop-poster.webp': 100_000,
    'property-404-mobile-poster.webp': 80_000,
  };

  for (const [file, max] of Object.entries(BUDGETS)) {
    test(`${file} is within its ${Math.round(max / 1000)} KB budget and cached`, async ({ request }) => {
      const res = await request.get(`/animations/${file}`);
      // The artwork is private (not in git): on a copy that does not have the files these checks do not apply
      test.skip(res.status() === 404, 'private animation files are not installed on this machine');
      expect(res.status()).toBe(200);
      expect((await res.body()).length).toBeLessThanOrEqual(max);
      expect(res.headers()['cache-control']).toMatch(/max-age=604800/);
      expect(res.headers()['cross-origin-resource-policy']).toBe('same-origin'); // other websites cannot embed or hot-link it
      expect(res.headers()['x-robots-tag']).toContain('noindex');
    });
  }

  test('range requests are supported (required for video in Safari/iOS)', async ({ request }) => {
    const res = await request.get('/animations/property-404-desktop.webm', { headers: { Range: 'bytes=0-99' } });
    test.skip(res.status() === 404, 'private animation files are not installed on this machine');
    expect(res.status()).toBe(206);
    expect(res.headers()['content-range']).toMatch(/^bytes 0-99\//);
    expect(res.headers()['accept-ranges']).toBe('bytes');
  });
});
