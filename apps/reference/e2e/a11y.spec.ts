import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

/*
 * The accessibility sweep: every page on a desktop and on a phone, in the dark
 * palette the app ships, plus the list with its sidebar hidden and scrolled
 * away. Serious and critical violations fail, and so do console errors.
 */

const PAGES = [
  '/',
  '/blog',
  '/blog?kind=til',
  '/blog?tag=python',
  '/blog?kind=til&tag=python',
  '/blog/measuring-before-optimising',
  '/blog/git-switch-dash',
];
const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];

async function expectNoBlockingViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([]);
}

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({
      colorScheme: 'dark',
      reducedMotion: 'reduce',
      viewport: { width: viewport.width, height: viewport.height },
    });

    for (const path of PAGES) {
      test(`axe: ${path}`, async ({ page }) => {
        const errors: string[] = [];
        page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
        await open(page, path);
        await expectNoBlockingViolations(page);
        expect(errors).toEqual([]);
      });
    }

    test('axe: the 404 page', async ({ page }) => {
      const response = await page.goto('/blog/no-such-post');
      expect(response?.status()).toBe(404);
      await expectNoBlockingViolations(page);
    });

    test('axe: the list with its sidebar hidden', async ({ page }) => {
      await open(page, '/blog');
      const hide = page.getByRole('button', { name: 'Hide' });
      if (!(await hide.isVisible())) await page.getByRole('button', { name: 'Filters' }).click();
      await hide.click();
      await expect(page.locator('aside')).toHaveAttribute('inert', '');
      await expectNoBlockingViolations(page);
    });

    test('axe: the list scrolled past the sidebar', async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: 480 });
      await open(page, '/blog?tag=python');
      await page.evaluate(() => window.scrollTo(0, 1000));
      await expect(page.locator('aside')).toHaveAttribute('inert', '');
      await expect(page.locator('aside')).toHaveAttribute('aria-hidden', 'true');
      await expectNoBlockingViolations(page);
    });

    test('no horizontal scroll on the list and a post', async ({ page }) => {
      for (const path of ['/blog', '/blog/measuring-before-optimising']) {
        await open(page, path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, path).toBeLessThanOrEqual(0);
      }
    });
  });
}
