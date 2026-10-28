import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ADMIN, newActor, signIn } from './helpers';

/** WCAG 2.2 A/AA automated checks (axe-core). Automated tools catch roughly a third of issues; manual review is still needed. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function audit(page: Page, label: string): Promise<void> {
  await page.waitForLoadState('networkidle');
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => `${v.id} [${v.impact}] x${v.nodes.length}: ${v.help}\n    e.g. ${v.nodes[0]?.target.join(' ')}`);
  expect(summary, `${label} has accessibility violations:\n${summary.join('\n')}`).toEqual([]);
}

const PUBLIC = ['/', '/properties', '/properties/the-grand-clifton-penthouse', '/blog', '/contact', '/about', '/privacy', '/terms', '/developments', '/faq', '/does-not-exist-a11y', '/properties/not-a-real-listing-a11y', '/properties?bathrooms=2', '/admin/login', '/properties?city=Lahore&minPrice=1'];

test.describe('public pages', () => {
  for (const path of PUBLIC) {
    test(`axe: ${path}`, async ({ page }) => {
      await page.goto(path);
      await audit(page, path);
    });
  }

  test('axe: mobile menu open', async ({ browser }) => {
    const ctx = await newActor(browser, 'a11y-mobile', { mobile: true });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await audit(page, 'mobile menu');
    await ctx.close();
  });

  test('axe: inquiry form with validation errors showing', async ({ page }) => {
    await page.goto('/contact');
    await page.getByRole('button', { name: 'Send inquiry' }).click();
    await expect(page.getByText('Enter your full name')).toBeVisible();
    await audit(page, 'contact form errors');
  });
});

test.describe('admin pages', () => {
  const ADMIN_PAGES = ['/admin', '/admin/properties', '/admin/properties/new', '/admin/leads', '/admin/appointments', '/admin/blog', '/admin/blog/new', '/admin/master-data', '/admin/staff', '/admin/settings'];

  test('axe: every admin screen', async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await newActor(browser, 'a11y-admin');
    const page = await ctx.newPage();
    await signIn(page, ADMIN);
    const failures: string[] = [];
    for (const path of ADMIN_PAGES) {
      await page.goto(path);
      await page.waitForSelector('h1', { timeout: 15_000 });
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      violations.forEach((v) => failures.push(`${path}: ${v.id} [${v.impact}] x${v.nodes.length}: ${v.help}\n    e.g. ${v.nodes[0]?.target.join(' ')}`));
    }
    expect(failures, failures.join('\n')).toEqual([]);
    await ctx.close();
  });
});
