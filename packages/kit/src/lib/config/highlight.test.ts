import { describe, expect, it } from 'vitest';
import { escapeSvelte, shikiHighlighter } from './highlight.js';

describe('shikiHighlighter', () => {
  it('escapes what Svelte would parse', () => {
    expect(escapeSvelte('{a}`b`\\')).toBe('&#123;a&#125;&#96;b&#96;&#92;');
  });

  it('highlights a known language into an {@html} block', async () => {
    const out = await shikiHighlighter()('const x = { a: `b` };', 'TS');
    expect(out.startsWith('{@html `<pre class="shiki css-variables"')).toBe(true);
    expect(out).toContain('var(--blog-code-token-keyword)');
    expect(out).not.toMatch(/#[0-9a-f]{6}/i);
    expect(out.endsWith('</pre>`}')).toBe(true);
    expect(out).toContain('&#123;');
    expect(out.slice('{@html'.length, -1)).not.toMatch(/[{}]/);
  });

  it('falls back to plain text for unknown or missing languages', async () => {
    const highlight = shikiHighlighter('github-light');
    expect(await highlight('x', 'no-such-language')).toContain('github-light');
    expect(await highlight('y', null)).toContain('<span');
  });

  it('retries a theme whose highlighter failed to load', async () => {
    const highlight = shikiHighlighter('no-such-theme');
    await expect(highlight('x', 'js')).rejects.toThrow();
    await expect(highlight('x', 'js')).rejects.toThrow();
  });
});
