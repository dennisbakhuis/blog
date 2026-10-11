import { describe, expect, it } from 'vitest';
import { BLOG_EXTENSIONS, blogMdsvexOptions, blogPreprocess } from './preprocess.js';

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
});
