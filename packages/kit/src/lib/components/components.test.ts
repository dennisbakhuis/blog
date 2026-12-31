import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount, type Component } from 'svelte';
import { sources } from '../__fixtures__/posts.js';
import { createBlog } from '../core/blog.js';
import { loadBlogList } from '../server/list.js';
import WritingTile from '../widgets/WritingTile.svelte';
import { loadLatestWriting } from '../widgets/latest.js';
import ListWithLede from '../__fixtures__/ListWithLede.svelte';
import BlogListPage from './BlogListPage.svelte';
import BlogPostPage from './BlogPostPage.svelte';
import PostList from './PostList.svelte';
import PostPage from './PostPage.svelte';

const blog = createBlog({
  config: {
    siteUrl: 'https://example.org',
    authorName: 'Sam',
    copy: { lede: 'Plain <b>text</b> lede.' },
  },
  sources,
});
const posts = await blog.posts();

let apps: ReturnType<typeof mount>[] = [];

function render<P extends Record<string, unknown>>(component: Component<P>, props: P): HTMLElement {
  const target = document.createElement('div');
  document.body.append(target);
  apps.push(mount(component, { target, props }));
  flushSync();
  return target;
}

function hrefs(root: ParentNode, selector = 'a'): string[] {
  return [...root.querySelectorAll(selector)].map((a) => a.getAttribute('href') ?? '');
}

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

function inert(root: ParentNode): boolean {
  const aside = root.querySelector('aside') as (HTMLElement & { inert?: boolean }) | null;
  return aside?.inert === true || aside?.hasAttribute('inert') === true;
}

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function text(el: Element | null | undefined): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  for (const app of apps) unmount(app);
  apps = [];
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('PostList', () => {
  it('groups posts by year with badges, tags and external links', () => {
    const root = render(PostList, { posts: posts.summaries(posts.all) });
    expect([...root.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      '2026',
      '2025',
      '1970',
    ]);
    expect(hrefs(root)).toEqual([
      '/blog/uv-scripts',
      'https://example.com/post?a=1&b=2',
      '/blog/first-article',
      '/blog/no-meta',
    ]);
    const external = root.querySelector('a[href^="https"]')!;
    expect(external.hasAttribute('rel')).toBe(false);
    expect(external.textContent).toContain('Published elsewhere ↗');
    expect(external.querySelector('[aria-hidden="true"]')?.textContent).toBe(' ↗');
    expect(root.querySelector('.blog-kind-badge')?.textContent).toBe('TIL');
    expect(root.querySelectorAll('.blog-post-summary')).toHaveLength(4);
    expect(root.querySelector('.blog-post-summary b')).toBeNull();
    expect(root.textContent).toContain('6 min');
  });

  it('drops summaries and reading time when compact', () => {
    const root = render(PostList, {
      posts: posts.summaries(posts.ofKind('til')),
      compact: true,
    });
    expect(root.querySelector('.compact')).not.toBeNull();
    expect(root.querySelectorAll('.blog-post-summary')).toHaveLength(0);
    expect(root.querySelectorAll('.blog-reading')).toHaveLength(0);
  });
});

describe('BlogListPage', () => {
  const page = async (query: string) =>
    render(BlogListPage, {
      data: await loadBlogList(blog, new URL(`https://example.org/blog${query}`)),
      config: blog.config,
    });

  it('shows the heading, the filters and the count', async () => {
    const root = await page('');
    expect(root.querySelector('section')?.classList.contains('blog')).toBe(true);
    expect(root.querySelector('h1')?.textContent).toBe('Writing');
    expect(root.querySelector('.blog-lede')?.textContent?.trim()).toBe('Plain <b>text</b> lede.');
    expect(root.querySelector('.blog-lede b')).toBeNull();
    const kinds = root.querySelector('nav[aria-label="Kind of post"]')!;
    expect(hrefs(kinds)).toEqual(['/blog', '/blog?kind=blog', '/blog?kind=til']);
    expect([...kinds.querySelectorAll('a')].map((a) => a.textContent)).toEqual([
      'Everything',
      'Articles',
      'TIL notes',
    ]);
    expect(kinds.querySelector('.active')?.textContent).toBe('Everything');
    const tags = root.querySelector('nav[aria-label="Filter by tag"]')!;
    expect(hrefs(tags)[0]).toBe('/blog');
    expect(hrefs(tags)).toContain('/blog?tag=python');
    expect(hrefs(root, 'a.blog-rss')).toEqual(['/feed.xml']);
    expect(text(root.querySelector('.blog-count-line'))).toBe('4 posts');
    expect(root.querySelector('aside')?.getAttribute('aria-label')).toBe('Filters');
    expect(root.querySelector('aside')?.getAttribute('aria-hidden')).toBe('false');
    expect(inert(root)).toBe(false);
    expect(root.querySelector('.blog-clear')).toBeNull();
  });

  it('reflects a kind and tag filter', async () => {
    const root = await page('?kind=til&tag=uv');
    expect(root.querySelector('h1')?.textContent).toBe('Today I learned');
    expect(text(root.querySelector('.blog-count-line'))).toBe('1 post · TIL notes · uv');
    const tags = root.querySelector('nav[aria-label="Filter by tag"]')!;
    expect(hrefs(tags)).toEqual(['/blog?kind=til', '/blog?kind=til&tag=uv']);
    expect(tags.querySelector('.active')?.textContent).toContain('uv');
    expect(hrefs(root, 'a.blog-clear')).toEqual(['/blog']);
    expect(root.querySelector('.compact')).not.toBeNull();
  });

  it('lists only tags with at least two posts, plus the active one', async () => {
    const root = await page('');
    const tags = root.querySelector('nav[aria-label="Filter by tag"]')!;
    expect(hrefs(tags)).toEqual(['/blog', '/blog?tag=python']);
    const all = render(BlogListPage, {
      data: await loadBlogList(blog, new URL('https://example.org/blog')),
      config: { ...blog.config, minTagPosts: 1 },
    });
    expect(hrefs(all.querySelector('nav[aria-label="Filter by tag"]')!)).toContain('/blog?tag=uv');
  });

  it('starts with the filters collapsed on a phone and opens them without storing it', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const root = await page('');
    flushSync();
    expect(root.querySelector('aside')?.getAttribute('aria-hidden')).toBe('true');
    expect(inert(root)).toBe(true);
    const show = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.startsWith('Filters'),
    )!;
    show.click();
    flushSync();
    expect(root.querySelector('aside')?.getAttribute('aria-hidden')).toBe('false');
    expect(localStorage.getItem('blog-filters')).toBeNull();
  });

  it('renders nothing above the heading', async () => {
    const root = await page('');
    expect(root.querySelector('.blog-kicker')).toBeNull();
    expect(root.querySelector('.blog-head')?.firstElementChild?.tagName).toBe('DIV');
    expect(root.querySelector('.blog-head div')?.firstElementChild?.tagName).toBe('H1');
  });

  it('hides and shows the sidebar, making it inert while hidden', async () => {
    const root = await page('?tag=python');
    const hide = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Hide')!;
    hide.click();
    flushSync();
    expect(localStorage.getItem('blog-filters')).toBe('hidden');
    expect(root.querySelector('aside')?.getAttribute('aria-hidden')).toBe('true');
    expect(inert(root)).toBe(true);
    const show = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.startsWith('Filters'),
    )!;
    expect(show.textContent).toBe('Filters (1)');
    show.click();
    flushSync();
    expect(localStorage.getItem('blog-filters')).toBe('shown');
    expect(root.querySelector('aside')?.getAttribute('aria-hidden')).toBe('false');
  });

  it('keeps one filters toggle that reports and controls the panel', async () => {
    const root = await page('');
    const toggles = [...root.querySelectorAll('button')].filter((b) =>
      b.textContent?.startsWith('Filters'),
    );
    expect(toggles).toHaveLength(1);
    const toggle = toggles[0];
    const aside = root.querySelector('aside')!;
    expect(toggle.getAttribute('aria-controls')).toBe(aside.id);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    flushSync();
    expect(toggle.isConnected).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    flushSync();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('moves focus into the panel on open and back to the toggle on Hide', async () => {
    localStorage.setItem('blog-filters', 'hidden');
    const root = await page('');
    const toggle = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.startsWith('Filters'),
    )!;
    toggle.focus();
    toggle.click();
    flushSync();
    await settle();
    const aside = root.querySelector('aside')!;
    expect(aside.contains(document.activeElement)).toBe(true);
    expect(document.activeElement?.tagName).toBe('A');
    const hide = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Hide')!;
    hide.click();
    flushSync();
    await settle();
    expect(document.activeElement).toBe(toggle);
  });

  it('marks the current kind and tag with aria-current', async () => {
    const root = await page('?kind=til&tag=uv');
    const current = [...root.querySelectorAll('[aria-current="page"]')].map((a) => text(a));
    expect(current).toEqual(['TIL notes', 'uv 1']);
  });

  it('starts hidden when the visitor hid the filters before', async () => {
    localStorage.setItem('blog-filters', 'hidden');
    const root = await page('');
    expect(root.querySelector('aside')?.getAttribute('aria-hidden')).toBe('true');
    expect(inert(root)).toBe(true);
  });

  it('takes the lede as a snippet with markup', async () => {
    const root = render(ListWithLede, {
      data: await loadBlogList(blog, new URL('https://example.org/blog')),
      config: blog.config,
    });
    expect(root.querySelector('.blog-lede abbr')?.getAttribute('title')).toBe('Today I learned');
    expect(text(root.querySelector('.blog-lede'))).toBe('Short TIL notes.');
  });

  it('takes its interface strings from the config', async () => {
    const config = {
      ...blog.config,
      copy: { ...blog.config.copy, ui: { ...blog.config.copy.ui, hide: 'Verberg', rss: 'Feed' } },
    };
    const root = render(BlogListPage, {
      data: await loadBlogList(blog, new URL('https://example.org/blog')),
      config,
    });
    expect([...root.querySelectorAll('button')].map((b) => b.textContent)).toContain('Verberg');
    expect(root.querySelector('a.blog-rss')?.textContent).toBe('Feed');
  });
});

describe('PostPage', () => {
  it('renders the post with its meta, tags and body', () => {
    const post = posts.find('elsewhere')!;
    const root = render(PostPage, { post, backHref: '/blog', backLabel: 'All writing' });
    expect(root.querySelector('article')?.classList.contains('blog')).toBe(true);
    expect(text(root.querySelector('a.blog-back'))).toBe('All writing');
    expect(root.querySelector('a.blog-back svg[aria-hidden="true"]')).not.toBeNull();
    expect(root.querySelector('h1')?.textContent).toBe('Published elsewhere');
    expect(text(root.querySelector('.blog-meta'))).toContain(
      'Saturday, 10 January 2026 · updated Sunday, 1 February 2026 · 3 min read',
    );
    expect(hrefs(root, 'a.blog-tag')).toEqual(['/blog?tag=writing']);
    expect(root.querySelector('.blog-prose')?.textContent).toContain(']]>');
  });

  it('appends the tag to a back link with a query', () => {
    const post = posts.find('uv-scripts')!;
    const root = render(PostPage, { post, backHref: '/blog?kind=til', backLabel: 'Back' });
    expect(hrefs(root, 'a.blog-tag')).toEqual([
      '/blog?kind=til&tag=python',
      '/blog?kind=til&tag=uv',
    ]);
    expect(root.querySelector('.blog-summary')?.textContent).toBe('Inline deps.');
  });
});

describe('the period of a story', () => {
  const about = (period: string) => ({ ...posts.find('uv-scripts')!, period });

  function spoken(el: Element): string {
    const copy = el.cloneNode(true) as Element;
    for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
    return text(copy);
  }

  it('stands in place of the publication date on a post and in the list', () => {
    const page = render(PostPage, { post: about('2017–2026'), backHref: '/b', backLabel: 'B' });
    const meta = page.querySelector('.blog-meta')!;
    expect(text(meta.querySelector('[aria-hidden="true"]'))).toBe('2017–2026');
    expect(spoken(meta)).toBe('2017 to 2026 · 1 min read');
    const list = render(PostList, { posts: [about('2017–2026')] });
    const date = list.querySelector('.blog-post-date')!;
    expect(spoken(date)).toBe('2017 to 2026');
    expect(list.querySelector('h2')?.textContent).toBe('2026');
  });

  it('reads a single year as written', () => {
    const list = render(PostList, { posts: [about('2019')] });
    expect(text(list.querySelector('.blog-post-date'))).toBe('2019');
    expect(list.querySelector('h2')?.textContent).toBe('2019');
    expect(list.querySelector('.blog-period [aria-hidden]')).toBeNull();
  });

  it('adds nothing without one', () => {
    const list = render(PostList, { posts: posts.summaries(posts.all) });
    expect(list.querySelector('.blog-period')).toBeNull();
    const page = render(PostPage, {
      post: posts.find('uv-scripts')!,
      backHref: '/b',
      backLabel: 'B',
    });
    expect(text(page.querySelector('.blog-meta'))).toBe('Monday, 4 May 2026 · 1 min read');
  });
});

describe('summaries with inline code', () => {
  const withCode = () => {
    const post = posts.find('uv-scripts')!;
    return { ...post, summary: 'Run `uv run <script>.py` & <b>go</b>.' };
  };

  it('renders backticks as code and escapes the rest in the list', () => {
    const root = render(PostList, { posts: [withCode()] });
    const summary = root.querySelector('.blog-post-summary')!;
    expect(summary.querySelector('code')?.textContent).toBe('uv run <script>.py');
    expect(summary.querySelector('b')).toBeNull();
    expect(text(summary)).toBe('Run uv run <script>.py & <b>go</b>.');
  });

  it('does the same for the lede on a post', () => {
    const root = render(PostPage, { post: withCode(), backHref: '/blog', backLabel: 'Back' });
    const summary = root.querySelector('.blog-summary')!;
    expect(summary.querySelector('code')?.textContent).toBe('uv run <script>.py');
    expect(summary.querySelector('b')).toBeNull();
  });
});

describe('PostPage end matter', () => {
  const post = () => posts.find('uv-scripts')!;

  it('links the newer and older post and always shows the author block', () => {
    const root = render(PostPage, {
      post: post(),
      backHref: '/blog?kind=til',
      backLabel: 'All TIL notes',
      config: {
        ...blog.config,
        author: { bio: 'Writes about data.', links: [{ label: 'Site', href: '/' }] },
      },
      neighbours: {
        newer: { path: '/blog/n', title: 'Newer one', kind: 'til' },
        older: { path: '/blog/o', title: 'Older one', kind: 'til' },
      },
    });
    const nav = root.querySelector('nav[aria-label="More posts"]')!;
    expect(hrefs(nav)).toEqual(['/blog/o', '/blog/n']);
    expect(text(nav)).toContain('Older one');
    const author = root.querySelector('.blog-author')!;
    expect(text(author.querySelector('.blog-author-name'))).toBe('Written by Sam');
    expect(text(author)).toContain('Writes about data.');
    expect(hrefs(author)).toEqual(['/', '/feed.xml']);
    expect(hrefs(root, 'a.blog-return')).toEqual(['/blog?kind=til']);
  });

  it('has no dead end without neighbours or a bio', () => {
    const root = render(PostPage, {
      post: post(),
      backHref: '/blog',
      backLabel: 'Back',
      config: blog.config,
    });
    expect(root.querySelector('nav[aria-label="More posts"]')).toBeNull();
    expect(root.querySelector('.blog-author-bio')).toBeNull();
    expect(hrefs(root.querySelector('.blog-author')!)).toEqual(['/feed.xml']);
    expect(hrefs(root, 'a.blog-return')).toEqual(['/blog']);
  });
});

describe('BlogPostPage', () => {
  it('goes back to the whole list from a post of the first kind', () => {
    const root = render(BlogPostPage, {
      post: posts.find('first-article')!,
      config: blog.config,
    });
    expect(hrefs(root, 'a.blog-back')).toEqual(['/blog']);
    expect(text(root.querySelector('a.blog-back'))).toBe('All writing');
    expect(hrefs(root, 'a.blog-tag')).toEqual(['/blog?tag=python', '/blog?tag=data']);
    const ld = document.head.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(ld?.textContent ?? '{}').url).toBe('https://example.org/blog/first-article');
  });

  it('goes back to the kind filter from a note, with a custom tag link', () => {
    const root = render(BlogPostPage, {
      post: posts.find('uv-scripts')!,
      config: blog.config,
      tagHref: (tag: string, back: string) => `${back}#${tag}`,
    });
    expect(hrefs(root, 'a.blog-back')).toEqual(['/blog?kind=til']);
    expect(text(root.querySelector('a.blog-back'))).toBe('All TIL notes');
    expect(hrefs(root, 'a.blog-tag')).toEqual(['/blog?kind=til#python', '/blog?kind=til#uv']);
  });

  it('links the tags of a note to the kind filter by default', () => {
    const root = render(BlogPostPage, {
      post: posts.find('uv-scripts')!,
      config: blog.config,
    });
    expect(hrefs(root, 'a.blog-tag')).toEqual([
      '/blog?kind=til&tag=python',
      '/blog?kind=til&tag=uv',
    ]);
  });
});

describe('WritingTile', () => {
  it('lists the latest posts with kind labels and the list link', async () => {
    const root = render(WritingTile, { posts: await loadLatestWriting(blog), config: blog.config });
    expect(root.querySelector('div')?.classList.contains('blog')).toBe(true);
    expect(root.querySelector('.blog-tile-title')?.textContent).toBe('Writing');
    expect(hrefs(root)).toEqual([
      '/blog',
      '/blog/uv-scripts',
      '/blog/elsewhere',
      '/blog/first-article',
    ]);
    expect([...root.querySelectorAll('.blog-tile-kind')].map((k) => k.textContent)).toEqual([
      'TIL',
      'Article',
      'Article',
    ]);
    expect(root.querySelector('.blog-tile-date')?.textContent).toBe('4 May 2026');
  });

  it('takes its own title, link and labels', () => {
    const root = render(WritingTile, {
      posts: [{ path: '/n/a', title: 'A', date: '2026-01-01', kind: 'note' }],
      config: { ...blog.config, kinds: [{ kind: 'note', label: 'Note', plural: 'Notes' }] },
      title: 'Notes',
      href: '/n',
      linkLabel: 'All notes',
    });
    expect(hrefs(root)).toEqual(['/n', '/n/a']);
    expect(root.querySelector('.blog-tile-kind')?.textContent).toBe('Note');
    expect(text(root.querySelector('.blog-tile-link'))).toBe('All notes');
    expect(root.querySelector('.blog-tile-link svg[aria-hidden="true"]')).not.toBeNull();
  });
});
