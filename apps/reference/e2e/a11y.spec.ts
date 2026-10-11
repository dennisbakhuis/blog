import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/*
 * The accessibility sweep: every public page on a desktop and on a phone, in
 * the dark palette the app ships. Serious and critical violations fail.
 */

const PAGES = [
  '/',
  '/blog',
  '/blog?kind=til',
  '/blog?tag=python',
  '/blog/measuring-before-optimising',
  '/blog/git-switch-dash',
];
const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];
const SCHEMES = ['dark'] as const;

for (const scheme of SCHEMES) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${scheme} ${viewport.name}`, () => {
      test.use({
        colorScheme: scheme,
        reducedMotion: 'reduce',
        viewport: { width: viewport.width, height: viewport.height },
      });

      for (const path of PAGES) {
        test(`axe: ${path}`, async ({ page }) => {
          const errors: string[] = [];
          page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
          await page.goto(path);
          await page.waitForLoadState('networkidle');
          const results = await new AxeBuilder({ page }).analyze();
          const blocking = results.violations.filter(
            (v) => v.impact === 'serious' || v.impact === 'critical',
          );
          expect(
            blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
          ).toEqual([]);
          expect(errors).toEqual([]);
        });
      }

      test('no horizontal scroll on the list and a post', async ({ page }) => {
        for (const path of ['/blog', '/blog/measuring-before-optimising']) {
          await page.goto(path);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, path).toBeLessThanOrEqual(0);
        }
      });
    });
  }
}
