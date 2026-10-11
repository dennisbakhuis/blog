import { defineConfig, devices } from '@playwright/test';

/* Fixed default; set E2E_APP_PORT to run two suites side by side. */
const APP_PORT = Number(process.env.E2E_APP_PORT ?? 4398);
const SITE_URL = `http://localhost:${APP_PORT}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: SITE_URL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm preview --port ${APP_PORT} --strictPort`,
    url: `${SITE_URL}/health`,
    reuseExistingServer: false,
    env: { PUBLIC_SITE_URL: SITE_URL },
  },
});
