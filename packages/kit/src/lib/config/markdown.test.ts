// @vitest-environment node
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { build, createServer, type InlineConfig, type Rollup } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BLOG_EXTENSIONS,
  blogMarkdown,
  blogMdsvexOptions,
  isDraftSource,
  type BlogMarkdownOptions,
} from './markdown.js';

/* The posts are outside the project root, as in a site that keeps them in a repository of their own. */
let root: string;
let posts: string;
const warnings: string[] = [];

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'blog-kit-root-'));
  posts = await mkdtemp(join(tmpdir(), 'blog-kit-posts-'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(posts, { recursive: true, force: true });
});

async function post(name: string, content: string): Promise<string> {
  const path = join(posts, name);
  await writeFile(path, content);
  return path;
}

function config(options: BlogMarkdownOptions): InlineConfig {
  return {
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [
      blogMarkdown(options),
      svelte({
        extensions: ['.svelte', ...BLOG_EXTENSIONS],
        configFile: false,
        compilerOptions: { dev: false },
        onwarn: (warning) => warnings.push(warning.code),
      }),
    ],
  };
}

/** Everything a build of one post writes, source maps included. */
async function built(path: string, options: BlogMarkdownOptions): Promise<string> {
  const result = (await build({
    ...config(options),
    build: {
      write: false,
      minify: false,
      sourcemap: true,
      ssr: path,
      rolldownOptions: { external: /^svelte/ },
    },
  })) as Rollup.RolldownOutput;
  return result.output
    .map((file) =>
      file.type === 'chunk' ? `${file.code}\n${JSON.stringify(file.map)}` : String(file.source),
    )
    .join('\n');
}

describe('blogMarkdown', () => {
  it('compiles markdown files only', () => {
    expect(BLOG_EXTENSIONS).toEqual(['.md']);
    expect(blogMdsvexOptions().extensions).toEqual(['.md']);
    expect(blogMdsvexOptions().smart_punctuation).toBe(true);
  });

  it('adds the kit’s plugins before the site’s own', () => {
    const own = { name: 'own' };
    const options = blogMdsvexOptions({ mdsvex: { plugins: [own], smart_punctuation: false } });
    expect(options.plugins?.map((plugin) => plugin.name)).toContain('blog-shiki');
    expect(options.plugins?.at(-1)).toBe(own);
    expect(options.smart_punctuation).toBe(false);
  });

  it('turns a markdown file into Svelte with links and highlighted code', async () => {
    const path = await post(
      'post.md',
      '---\ntitle: T\ndate: 2026-06-02\n---\n\nSee [[demo:42]], "quoted".\n\n```js\nlet a = {};\n```\n',
    );
    const code = await built(path, {
      crosslinks: { demo: (ref) => ({ href: `/demo/${ref}` }) },
    });
    expect(code).toContain('<a href="/demo/42">42</a>, “quoted”');
    expect(code).toContain('shiki css-variables');
    expect(code).toContain('tabindex="0"');
    expect(code).not.toContain('svelte-ignore');
    expect(warnings).toEqual([]);
    expect(code).toMatch(/"?date"?: "2026-06-02"/);
  });

  it('keeps external links and, with `images: false`, relative images as written', async () => {
    const path = await post('links.md', '[a](https://example.org/) [b](/b) ![c](c.png)\n');
    const code = await built(path, { images: false });
    expect(code).toContain('<a href="https://example.org/" rel="nofollow">a</a>');
    expect(code).toContain('<a href="/b">b</a>');
    expect(code).toContain('src="c.png"');
  });

  it('recognises drafts by their frontmatter', () => {
    expect(isDraftSource('---\ntitle: T\ndraft: true\n---\n\nBody')).toBe(true);
    expect(isDraftSource("---\ndraft: 'true' # wip\n---\n")).toBe(true);
    expect(isDraftSource('---\ndraft: false\n---\n')).toBe(false);
    expect(isDraftSource('No frontmatter, draft: true')).toBe(false);
  });

  it('recognises every spelling mdsvex reads as a draft', () => {
    expect(isDraftSource('--- \r\ndraft: True\r\n---  \r\nBody')).toBe(true);
    expect(isDraftSource('---\n"draft" : TRUE\n---')).toBe(true);
    expect(isDraftSource('---\nnot-draft: true\n---\n')).toBe(false);
  });

  it('fails a build on a date or period the loaders would refuse, naming the file', async () => {
    const period = await post('period.md', '---\nperiod: 2026-2017\n---\n');
    await expect(built(period, {})).rejects.toThrow(/period\.md: period ends before it starts/);
    const date = await post('date.md', '---\ndate: June 2026\n---\n');
    await expect(built(date, {})).rejects.toThrow(/date\.md: dates must be YYYY-MM-DD/);
    const fine = await post('fine.md', '---\ndate: 2026-06-02\nperiod: 2019\n---\n\nBody.\n');
    expect(await built(fine, {})).toContain('Body.');
  });

  it('strips drafts when asked, keeping only the draft flag', async () => {
    const source = '---\ntitle: Secret\ndraft: true\n---\n\nSecret body text.\n';
    const secret = await post('hidden.md', source);
    const stripped = await built(secret, { stripDrafts: true });
    expect(stripped).not.toContain('Secret');
    expect(stripped).toMatch(/"?draft"?: true/);
    const open = await post('public.md', 'Public body.\n');
    expect(await built(open, { stripDrafts: true })).toContain('Public body.');
    expect(await built(secret, { stripDrafts: false })).toContain('Secret body text.');
  });

  it('strips drafts by default only in production', async () => {
    const path = await post('default.md', '---\ndraft: true\n---\n\nSecret body text.\n');
    const server = await createServer({
      ...config({}),
      appType: 'custom',
      server: { middlewareMode: true, ws: false, watch: null },
    });
    try {
      const module = await server.transformRequest(path, { ssr: true });
      expect(module?.code).toContain('Secret body text.');
    } finally {
      await server.close();
    }
    const env = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(await built(path, {})).not.toContain('Secret');
    } finally {
      process.env.NODE_ENV = env;
    }
  });
});
