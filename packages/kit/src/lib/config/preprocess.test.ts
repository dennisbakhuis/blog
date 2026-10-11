import { describe, expect, it } from 'vitest';
import { BLOG_EXTENSIONS, blogMdsvexOptions, blogPreprocess, isDraftSource } from './preprocess.js';

describe('blogPreprocess', () => {
  it('compiles markdown files only', () => {
    expect(BLOG_EXTENSIONS).toEqual(['.md']);
    expect(blogMdsvexOptions().extensions).toEqual(['.md']);
    expect(blogMdsvexOptions().remarkPlugins).toEqual([]);
  });

  it('adds the crosslinks plugin before the site’s own remark plugins', () => {
    const own = () => () => undefined;
    const options = blogMdsvexOptions({
      crosslinks: { dive: (ref) => ({ href: `/dive/${ref}` }) },
      mdsvex: { remarkPlugins: [own], smartypants: false },
    });
    expect(options.remarkPlugins).toHaveLength(2);
    expect(options.remarkPlugins?.[1]).toBe(own);
    expect(options.smartypants).toBe(false);
  });

  it('turns a markdown file into Svelte with links and highlighted code', async () => {
    const pre = blogPreprocess({ crosslinks: { demo: (ref) => ({ href: `/demo/${ref}` }) } });
    const result = await pre.markup!({
      content: '---\ntitle: T\n---\n\nSee [[demo:42]].\n\n```js\nlet a = {};\n```\n',
      filename: 'post.md',
    });
    const code = result && 'code' in result ? result.code : '';
    expect(code).toContain('<a href="/demo/42">42</a>');
    expect(code).toContain('shiki github-dark-default');
  });

  it('recognises drafts by their frontmatter', () => {
    expect(isDraftSource('---\ntitle: T\ndraft: true\n---\n\nBody')).toBe(true);
    expect(isDraftSource("---\ndraft: 'true' # wip\n---\n")).toBe(true);
    expect(isDraftSource('---\ndraft: false\n---\n')).toBe(false);
    expect(isDraftSource('No frontmatter, draft: true')).toBe(false);
  });

  it('strips drafts when asked, keeping only the draft flag', async () => {
    const source = '---\ntitle: Secret\ndraft: true\n---\n\nSecret body text.\n';
    const strip = blogPreprocess({ stripDrafts: true });
    const out = await strip.markup!({ content: source, filename: 'secret.md' });
    const code = out && 'code' in out ? out.code : '';
    expect(code).not.toContain('Secret');
    const kept = await strip.markup!({ content: 'Public body.\n', filename: 'public.md' });
    expect(kept && 'code' in kept ? kept.code : '').toContain('Public body.');
    expect(await strip.markup!({ content: source, filename: 'x.svelte' })).toBeUndefined();
    const keep = await blogPreprocess({ stripDrafts: false }).markup!({
      content: source,
      filename: 'secret.md',
    });
    expect(keep && 'code' in keep ? keep.code : '').toContain('Secret body text.');
  });
});
