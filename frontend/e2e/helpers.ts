import type { Browser, BrowserContext, Page } from '@playwright/test';

export const API = process.env.E2E_API_URL || 'http://localhost:5000/api/v1';

// Seeded development accounts (see database/seed/seed.ts). Override via env for other environments.
export const ADMIN = { email: process.env.E2E_ADMIN_EMAIL || 'admin@apnaproperty.com', password: process.env.E2E_PASSWORD || 'DevPassword123!' };
export const AGENT = { email: process.env.E2E_AGENT_EMAIL || 'agent@apnaproperty.com', password: process.env.E2E_PASSWORD || 'DevPassword123!' };

// Unique per run so reruns never collide and never touch other records
export const RUN = Date.now().toString(36);

/** Each role gets its own rate-limit bucket via the non-production test header. */
export const newActor = (browser: Browser, name: string, opts: { mobile?: boolean } = {}): Promise<BrowserContext> =>
  browser.newContext({
    extraHTTPHeaders: { 'x-test-client-ip': `e2e-${RUN}-${name}` },
    ...(opts.mobile ? { viewport: { width: 375, height: 812 } } : {}),
  });

export async function signIn(page: Page, creds: { email: string; password: string }): Promise<void> {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(creds.email);
  await page.getByLabel('Password').fill(creds.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/admin');
}

/** Valid 1x1 PNG used for upload tests. */
export const PNG_1X1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

export const futureLocal = (days: number): string => {
  const d = new Date(Date.now() + days * 86_400_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T10:00`;
};
