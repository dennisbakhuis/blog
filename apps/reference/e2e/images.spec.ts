import { expect, test } from '@playwright/test';
import { SITE_URL, open } from './helpers';

const POST = '/blog/measuring-before-optimising';

test('a post image is served as AVIF, fills the column and keeps its place', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, POST);
  const first = page.getByRole('img', { name: 'A sandy reef with orange fish under clear water' });
  await expect(first).toHaveAttribute('width', '1600');
  await expect(first).toHaveAttribute('height', '1066');
  await expect(first).not.toHaveAttribute('loading');
  await expect(page.locator('.blog-figure figcaption')).toContainText('it’s here');
  await expect.poll(() => first.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/avif$/);
  const shown = await first.evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.round(shown)).toBe(624);

  const second = page.getByRole('img', { name: 'The reef again, turned upright' });
  await expect(second).toHaveAttribute('loading', 'lazy');
  await expect(second).toHaveAttribute('decoding', 'async');
  await expect(second).toHaveAttribute('width', '600');
  await expect(second).toHaveAttribute('height', '900');

  const src = await first.evaluate((el: HTMLImageElement) => el.currentSrc);
  const response = await page.request.get(src);
  expect(response.headers()['cache-control']).toContain('immutable');
  expect(response.headers()['content-type']).toBe('image/avif');
});

test('a post image fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, POST);
  const image = page.locator('.blog-figure img').first();
  const shown = await image.evaluate((el) => el.getBoundingClientRect().width);
  expect(shown).toBeLessThanOrEqual(360);
  expect(shown).toBeGreaterThan(300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('the feed links images in full', async ({ request }) => {
  const feed = await (await request.get('/feed.xml')).text();
  const urls = [...feed.matchAll(/<img src="([^"]+)"/g)].map((match) => match[1]);
  expect(urls).toHaveLength(2);
  for (const url of urls) {
    expect(url.startsWith(`${SITE_URL}/_app/immutable/assets/`)).toBe(true);
    expect((await request.get(url)).status()).toBe(200);
  }
});
