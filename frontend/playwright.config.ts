import { defineConfig } from '@playwright/test';

/**
 * E2E tests run against the real stack: Next.js (:3000), Express API (:5000) and the local Docker MySQL.
 * Existing servers are reused; otherwise they are started. Uses the installed Chrome (no browser download).
 * All data created by the tests is prefixed "E2E" and the property is archived at the end of the run.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    { command: 'npx tsx src/server.ts', cwd: '../backend', url: 'http://localhost:5000/api/v1/health', reuseExistingServer: true, timeout: 60_000 },
    { command: 'npx next start -p 3000', url: 'http://localhost:3000', reuseExistingServer: true, timeout: 60_000 },
  ],
});
