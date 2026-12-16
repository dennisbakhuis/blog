import { expect, test, type Page } from '@playwright/test';
import { SITE_URL, open } from './helpers';

test.use({ reducedMotion: 'reduce', colorScheme: 'dark' });

async function postTitles(page: Page): Promise<string[]> {
  return page.locator('.blog-post-title').allTextContents();
}

test('the list shows every published post, newest first, without the draft', async ({ page }) => {
  await open(page, '/blog');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Writing');
  await expect(page.locator('.blog-lede abbr')).toHaveAttribute('title', 'Today I learned');
  const titles = await postTitles(page);
  expect(titles).toHaveLength(4);
  expect(titles[0]).toContain('The walrus operator');
  expect(titles.join('|')).not.toContain('draft');
  await expect(page.locator('.blog-count-line')).toHaveText('4 posts');
});

test('the kind and tag filters work from the URL and from the sidebar', async ({ page }) => {
  await open(page, '/blog?kind=til');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today I learned');
  await expect(page.locator('.blog-count-line')).toHaveText('2 posts · TIL notes');

  await open(page, '/blog?tag=python');
  await expect(page.locator('.blog-count-line')).toHaveText('2 posts · python');

  await open(page, '/blog?kind=til&tag=python');
  expect(await postTitles(page)).toEqual(['TILThe walrus operator works inside comprehensions']);

  await open(page, '/blog');
  await page
    .getByRole('navigation', { name: 'Filter by tag' })
    .getByRole('link', { name: /^python/ })
    .click();
  await expect(page).toHaveURL(/\/blog\?tag=python$/);
  await page
    .getByRole('navigation', { name: 'Kind of post' })
    .getByRole('link', { name: 'Articles' })
    .click();
  await expect(page).toHaveURL(/\/blog\?kind=blog&tag=python$/);
  await expect(page.locator('.blog-count-line')).toHaveText('1 post · Articles · python');
  await page.getByRole('link', { name: 'Clear' }).click();
  await expect(page).toHaveURL(/\/blog$/);
});

test('the filter sidebar can be hidden and stays hidden after a reload', async ({ page }) => {
  await open(page, '/blog');
  const sidebar = page.getByRole('complementary', { name: 'Filters' });
  await expect(sidebar).toBeVisible();
  await page.getByRole('button', { name: 'Hide' }).click();
  await expect(page.getByRole('button', { name: 'Filters' })).toBeVisible();
  await page.reload();
  await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
  await expect(page.getByRole('button', { name: 'Filters' })).toBeVisible();
  await page.getByRole('button', { name: 'Filters' }).click();
  await expect(page.getByRole('button', { name: 'Hide' })).toBeVisible();
});

test('Tab reaches the kinds, the tags, the RSS link and the posts in order', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/blog');
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      if (!el.closest('.blog-page')) return { href: '', focus: true };
      const style = getComputedStyle(el);
      return {
        href: el.getAttribute('href') ?? el.tagName,
        focus: style.outlineStyle !== 'none' && style.outlineWidth !== '0px',
      };
    });
    if (!stop) break;
    if (!stop.href) continue;
    expect(stop.focus, `${stop.href} shows focus`).toBe(true);
    seen.push(stop.href);
  }
  const at = (href: string) => seen.indexOf(href);
  expect(at('/blog?kind=blog')).toBeGreaterThan(at('/blog'));
  expect(at('/blog?kind=til')).toBeGreaterThan(at('/blog?kind=blog'));
  expect(at('/blog?tag=python')).toBeGreaterThan(at('/blog?kind=til'));
  expect(at('/feed.xml')).toBeGreaterThan(at('/blog?tag=python'));
  const posts = [
    '/blog/python-walrus-in-comprehensions',
    '/blog/measuring-before-optimising',
    '/blog/git-switch-dash',
    '/blog/plain-text-files-outlive-apps',
  ].map(at);
  expect(posts[0]).toBeGreaterThan(at('/feed.xml'));
  expect(posts).toEqual([...posts].sort((a, b) => a - b));
});

test('a post renders its body, cross-links, highlighted code and JSON-LD', async ({ page }) => {
  await open(page, '/blog/measuring-before-optimising');
  await expect(page).toHaveTitle('Measuring before optimising — Reference blog');
  await expect(
    page.getByRole('link', { name: 'All writing', exact: true }).first(),
  ).toHaveAttribute('href', '/blog');
  await expect(page.getByRole('link', { name: 'demo #42' })).toHaveAttribute('href', '/demo/42');
  await expect(page.getByRole('link', { name: 'first attempt' })).toHaveAttribute(
    'href',
    '/demo/7',
  );
  await expect(page.locator('pre.shiki')).toBeVisible();
  await expect(page.locator('.blog-meta')).toContainText('updated');
  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
  );
  expect(ld['@type']).toBe('Article');
  expect(ld.headline).toBe('Measuring before optimising');
  expect(ld.url).toBe(`${SITE_URL}/blog/measuring-before-optimising`);
});

test('a post ends with its neighbours, the author and a way back', async ({ page }) => {
  await open(page, '/blog/measuring-before-optimising');
  const nav = page.getByRole('navigation', { name: 'More posts' });
  await expect(nav.getByRole('link')).not.toHaveCount(0);
  await expect(page.locator('.blog-author')).toContainText('Written by Sam Example');
  await expect(page.locator('.blog-author').getByRole('link', { name: 'RSS feed' })).toBeVisible();
  await expect(page.locator('a.blog-return')).toHaveAttribute('href', '/blog');
});

test('code reads on the ink panel through the CSS-variables theme', async ({ page }) => {
  await open(page, '/blog/measuring-before-optimising');
  const colours = await page
    .locator('pre.shiki span[style]')
    .evaluateAll((els) => [...new Set(els.map((el) => getComputedStyle(el).color))]);
  expect(colours.length).toBeGreaterThan(1);
  await expect(page.locator('pre.shiki')).toHaveCSS(
    'background-color',
    /rgb\(13, 34, 51\)|rgb\(11, 44, 66\)/,
  );
});

test('on a phone the filters start collapsed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/blog');
  await expect(page.getByRole('complementary', { name: 'Filters' })).toBeHidden();
  await page.getByRole('button', { name: 'Filters' }).click();
  await expect(page.getByRole('navigation', { name: 'Kind of post' })).toBeVisible();
});

test('the filters toggle stays put and keeps focus with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/blog');
  const toggle = page.getByRole('button', { name: 'Filters' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const panelId = await toggle.getAttribute('aria-controls');
  expect(panelId).toBeTruthy();
  await expect(page.locator(`#${panelId}`)).toHaveAttribute('aria-label', 'Filters');

  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: 'Kind of post' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.closest('aside') !== null))
    .toBe(true);

  await page.getByRole('button', { name: 'Hide' }).focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();

  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('without JavaScript the phone filters are open and reachable', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
    baseURL: SITE_URL,
  });
  const page = await context.newPage();
  await page.goto('/blog');
  await expect(page.getByRole('navigation', { name: 'Kind of post' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'TIL notes' })).toBeVisible();
  await context.close();
});

test('the current filter is marked, not just coloured', async ({ page }) => {
  await open(page, '/blog?kind=til');
  const current = page.getByRole('navigation', { name: 'Kind of post' }).locator('[aria-current]');
  await expect(current).toHaveText('TIL notes');
});

test('the home tile link ends in a drawn arrow, not a glyph', async ({ page }) => {
  await open(page, '/');
  const link = page.locator('.blog-tile-link');
  await expect(link.locator('svg[aria-hidden="true"]')).toHaveCount(1);
  expect(await link.textContent()).not.toContain('→');
});

test('a TIL note goes back to the TIL list', async ({ page }) => {
  await open(page, '/blog/git-switch-dash');
  await expect(page).toHaveTitle(
    'TIL: git switch - goes back to the previous branch — Reference blog',
  );
  await expect(
    page.getByRole('link', { name: 'All TIL notes', exact: true }).first(),
  ).toHaveAttribute('href', '/blog?kind=til');
  await expect(page.getByRole('link', { name: 'git', exact: true })).toHaveAttribute(
    'href',
    '/blog?kind=til&tag=git',
  );
});

test('the home tile lists the latest posts', async ({ page }) => {
  await open(page, '/');
  await expect(page.locator('.blog-tile li')).toHaveCount(3);
  await expect(page.locator('.blog-tile-title')).toHaveText('Latest posts');
  await expect(page.getByRole('link', { name: 'All writing' })).toHaveAttribute('href', '/blog');
});

test('the feed is RSS with one item per published post', async ({ page, request }) => {
  const response = await request.get('/feed.xml');
  expect(response.headers()['content-type']).toBe('application/rss+xml; charset=utf-8');
  const xml = await response.text();
  await page.goto('/health');
  const parsed = await page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    return {
      error: doc.querySelector('parsererror')?.textContent ?? null,
      root: doc.documentElement.nodeName,
      items: doc.querySelectorAll('item').length,
      title: doc.querySelector('channel > title')?.textContent,
      link: doc.querySelector('channel > link')?.textContent,
    };
  }, xml);
  expect(parsed).toEqual({
    error: null,
    root: 'rss',
    items: 4,
    title: 'Reference blog — writing',
    link: SITE_URL,
  });
  expect(xml).not.toContain('draft');
});

test('an unknown post is a 404', async ({ request }) => {
  expect((await request.get('/blog/no-such-post')).status()).toBe(404);
  expect((await request.get('/blog/draft-post')).status()).toBe(404);
});
