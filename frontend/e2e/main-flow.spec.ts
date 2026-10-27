import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { ADMIN, AGENT, RUN, newActor, signIn, PNG_1X1, futureLocal } from './helpers';

/**
 * The golden business loop, end to end through the real UI:
 * admin creates + publishes a property -> visitor finds it -> inquiry + viewing request ->
 * CRM assignment -> agent works the lead -> admin confirms viewing -> status change reaches the public site -> logout.
 */
test.describe.configure({ mode: 'serial' });

const TITLE = `E2E Villa ${RUN}`;
const PRICE = String(71_000_000 + (parseInt(RUN, 36) % 900_000)); // unique, so the price filter finds only this listing
const VISITOR = { name: `E2E Visitor ${RUN}`, email: `e2e.${RUN}@example.com`, phone: '+923001112233' };
const VIEWER = { name: `E2E Viewer ${RUN}`, email: `e2e.viewer.${RUN}@example.com`, phone: '+923004445566' };

let ctxAdmin: BrowserContext, ctxVisitor: BrowserContext, ctxAgent: BrowserContext;
let admin: Page, visitor: Page, agent: Page;
let propertyUrl = '';
let slug = '';

test.beforeAll(async ({ browser }) => {
  ctxAdmin = await newActor(browser, 'admin');
  ctxVisitor = await newActor(browser, 'visitor');
  ctxAgent = await newActor(browser, 'agent');
  [admin, visitor, agent] = await Promise.all([ctxAdmin.newPage(), ctxVisitor.newPage(), ctxAgent.newPage()]);
});
test.afterAll(async () => {
  await Promise.all([ctxAdmin?.close(), ctxVisitor?.close(), ctxAgent?.close()]);
});

test('1. admin signs in and sees real dashboard metrics', async () => {
  await signIn(admin, ADMIN);
  await expect(admin.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(admin.getByText('Total properties')).toBeVisible();
  await expect(admin.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Staff' })).toBeVisible();
});

test('2. session survives a page reload (cookie-based refresh)', async () => {
  await admin.reload();
  await expect(admin.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('3. admin creates a draft property', async () => {
  await admin.goto('/admin/properties/new');
  await admin.getByLabel('Title').fill(TITLE);
  await admin.getByLabel('Description').fill('Automated E2E test listing. Safe to archive. Created by Playwright.');
  await admin.getByLabel('Price (PKR)').fill(PRICE);
  await admin.getByLabel('Category').selectOption({ index: 1 });
  await admin.getByLabel('Location').selectOption({ index: 1 });
  await admin.getByLabel('Bedrooms').fill('4');
  await admin.getByLabel('Bathrooms').fill('3');
  await admin.getByLabel('Area size').fill('10');
  await admin.getByLabel('Street address').fill('E2E Street 1');
  await admin.getByRole('button', { name: 'Create draft' }).click();
  await admin.waitForURL(/\/admin\/properties\/[0-9a-f-]{36}$/);
  await expect(admin.getByRole('heading', { name: 'Edit property' })).toBeVisible();
  await expect(admin.getByText('Draft', { exact: true })).toBeVisible();
  propertyUrl = admin.url();
});

test('4. publishing without an image is refused', async () => {
  await admin.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(admin.getByText('Add at least one image before publishing').first()).toBeVisible();
});

test('5. admin uploads an image; it is previewed and set as cover', async () => {
  await admin.locator('#image-upload').setInputFiles({ name: 'e2e.png', mimeType: 'image/png', buffer: PNG_1X1 });
  const thumb = admin.locator('main img[src*="-thumb.webp"]');
  await expect(thumb).toHaveCount(1);
  await expect(admin.getByRole('button', { name: 'Cover image' })).toBeVisible();
  expect(await thumb.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test('6. a non-image file is rejected by the server', async () => {
  await admin.locator('#image-upload').setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('this is not an image') });
  await expect(admin.getByText('File is not a valid image')).toBeVisible();
  await expect(admin.locator('main img[src*="-thumb.webp"]')).toHaveCount(1);
});

test('7. admin publishes the property', async () => {
  await admin.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(admin.getByText('Published', { exact: true })).toBeVisible();
  const link = admin.getByRole('link', { name: /View on website/ });
  await expect(link).toBeVisible();
  slug = (await link.getAttribute('href'))!.split('/').pop()!;
  expect(slug).toContain('e2e-villa');
});

test('8. visitor finds the listing through the price filter', async () => {
  await visitor.goto(`/properties?minPrice=${PRICE}&maxPrice=${PRICE}`);
  await expect(visitor.getByText('1 property found')).toBeVisible();
  await visitor.getByRole('link', { name: `View ${TITLE}` }).click();
  await visitor.waitForURL(`**/properties/${slug}`);
});

test('9. detail page shows correct data', async () => {
  await expect(visitor.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
  await expect(visitor.getByText('PKR 7.1', { exact: false }).first()).toBeVisible();
  await expect(visitor.getByText('4 Bedrooms', { exact: true })).toBeVisible();
  await expect(visitor.locator('script[type="application/ld+json"]').first()).toBeAttached();
  const img = visitor.locator('main img').first();
  await expect(img).toBeVisible();
  expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test('10. inquiry form validates, then submits with a reference code', async () => {
  const form = visitor.getByRole('form', { name: 'Send an inquiry' });
  await form.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(form.getByText('Enter your full name')).toBeVisible();
  await form.getByLabel('Full name').fill(VISITOR.name);
  await form.getByLabel('Email').fill(VISITOR.email);
  await form.getByLabel('Phone / WhatsApp').fill(VISITOR.phone);
  await form.getByLabel('Message').fill('E2E inquiry: please call me about this property.');
  await form.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(visitor.getByText('Inquiry submitted successfully')).toBeVisible();
  await expect(visitor.getByText(/Reference: LD-\d+/)).toBeVisible();
});

test('11. visitor requests a viewing', async () => {
  const form = visitor.getByRole('form', { name: 'Schedule a viewing' });
  await form.getByLabel('Full name').fill(VIEWER.name);
  await form.getByLabel('Email').fill(VIEWER.email);
  await form.getByLabel('Phone / WhatsApp').fill(VIEWER.phone);
  await form.getByLabel('Preferred date & time').fill(futureLocal(7));
  await form.getByRole('button', { name: 'Request viewing' }).click();
  await expect(visitor.getByText(/Viewing requested/)).toBeVisible();
  await expect(visitor.getByText(/Reference: APT-\d+/)).toBeVisible();
});

test('12. the inquiry appears in the admin CRM and is assigned to the agent', async () => {
  await admin.goto('/admin/leads');
  await admin.getByLabel('Search leads').fill(VISITOR.name);
  await admin.getByRole('link', { name: VISITOR.name }).click();
  await expect(admin.getByRole('heading', { name: VISITOR.name })).toBeVisible();
  await expect(admin.getByText('E2E inquiry: please call me')).toBeVisible();
  const agentOption = admin.locator('#s-agent option', { hasText: 'Zubair' });
  await admin.locator('#s-agent').selectOption(await agentOption.getAttribute('value') as string);
  await expect(admin.getByText('Lead assigned to Zubair')).toBeVisible();
});

test('13. the agent signs in, sees only the assigned lead and works it', async () => {
  await signIn(agent, AGENT);
  await expect(agent.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Staff' })).toHaveCount(0); // role-aware nav
  await agent.goto('/admin/leads');
  await agent.getByLabel('Search leads').fill(VISITOR.name);
  await agent.getByRole('link', { name: VISITOR.name }).click();
  await agent.getByLabel('Status', { exact: true }).selectOption('CONTACTED');
  await expect(agent.getByText('Status changed from NEW to CONTACTED')).toBeVisible();
  await agent.getByLabel('Note').fill('E2E call made, client wants a viewing.');
  await agent.getByRole('button', { name: 'Save activity' }).click();
  await expect(agent.getByText('E2E call made, client wants a viewing.')).toBeVisible();
  // Agents cannot reassign leads
  await expect(agent.locator('#s-agent')).toHaveCount(0);
});

test('14. admin confirms the viewing request', async () => {
  await admin.goto('/admin/appointments');
  const card = admin.locator('li', { hasText: VIEWER.name });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Confirm' }).click();
  await expect(card.getByText('Confirmed', { exact: true })).toBeVisible();
});

test('15. admin marks the property Sold and the public page reflects it', async () => {
  await admin.goto(propertyUrl);
  await admin.getByLabel('Availability').selectOption('SOLD');
  await expect(admin.getByText('Availability updated')).toBeVisible();
  // Public pages are cached for up to 30s by design; poll until they catch up
  await expect(async () => {
    await visitor.goto(`/properties/${slug}`);
    await expect(visitor.getByText('Sold', { exact: true }).first()).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 60_000, intervals: [3000] });
});

test('16. admin archives the property; it leaves the public site', async () => {
  admin.once('dialog', (d) => d.accept());
  await admin.goto(propertyUrl);
  await admin.getByRole('button', { name: 'Archive' }).click();
  await expect(admin.getByText('Archived', { exact: true })).toBeVisible();
  await expect(async () => {
    const res = await visitor.goto(`/properties/${slug}`);
    expect(res?.status()).toBe(404);
  }).toPass({ timeout: 60_000, intervals: [3000] });
});

test('17. logout ends the session and protects admin pages', async () => {
  await admin.getByRole('button', { name: 'Sign out' }).click();
  await admin.waitForURL('**/admin/login');
  await admin.goto('/admin/leads');
  await admin.waitForURL('**/admin/login');
  await expect(admin.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
});
