import type { Page } from '@playwright/test';

export const SITE_URL = `http://localhost:${process.env.E2E_APP_PORT ?? 4398}`;

/** Open a page and wait until the app has hydrated (the layout marks <html>). */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
}
