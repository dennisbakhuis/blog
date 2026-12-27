// @vitest-environment node
import { compile_async } from 'mdsvex';
import { describe, expect, it } from 'vitest';
import { shikiHighlighter } from './highlight.js';

async function render(code: string, lang: string, theme?: string): Promise<string> {
  const highlight = shikiHighlighter(theme);
  const fence = '```';
  const result = await compile_async(`${fence}${lang}\n${code}\n${fence}\n`, {
    highlight,
    plugins: [highlight.plugin],
  });
  return result.code;
}

describe('shikiHighlighter', () => {
  it('escapes what Svelte would parse', async () => {
    const out = await render('{a}`b`\\', 'text');
    expect(out).toContain('&#123;a&#125;`b`\\');
  });

  it('highlights a known language', async () => {
    const out = await render('const x = { a: `b` };', 'TS');
    expect(out).toMatch(/^(<!--.*?-->)?<pre class="shiki css-variables"/);
    expect(out).toContain('var(--blog-code-token-keyword)');
    expect(out).not.toMatch(/#[0-9a-f]{6}/i);
    expect(out.trimEnd().endsWith('</pre>')).toBe(true);
    expect(out).toContain('&#123;');
    expect(out).not.toMatch(/[{}]/);
  });

  it('falls back to plain text for unknown or missing languages', async () => {
    expect(await render('x', 'no-such-language', 'github-light')).toContain('github-light');
    expect(await render('y', '', 'github-light')).toContain('<span');
  });

  it('leaves code spans to mdsvex', () => {
    const highlight = shikiHighlighter();
    expect(highlight('x', { lang: 'ts', meta: '', inline: true })).toBeNull();
  });

  it('says so when its plugin is missing', () => {
    const highlight = shikiHighlighter();
    expect(() => highlight('x', { lang: 'ts', meta: '', inline: false })).toThrow(/plugin/);
  });

  it('retries a theme whose highlighter failed to load', async () => {
    await expect(render('x', 'js', 'no-such-theme')).rejects.toThrow();
    await expect(render('x', 'js', 'no-such-theme')).rejects.toThrow();
  });
});
