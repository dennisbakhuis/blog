/**
 * Build-time syntax highlighting for mdsvex code fences via Shiki. Runs only
 * while Vite compiles the markdown, so the grammars never ship to the browser.
 */
import { createHighlighter, type BundledLanguage, type Highlighter } from 'shiki';

export const DEFAULT_SHIKI_THEME = 'github-dark-default';

const highlighters = new Map<string, Promise<Highlighter>>();

function getHighlighter(theme: string): Promise<Highlighter> {
  let highlighter = highlighters.get(theme);
  if (!highlighter) {
    highlighter = createHighlighter({ themes: [theme], langs: [] });
    highlighters.set(theme, highlighter);
    highlighter.catch(() => highlighters.delete(theme));
  }
  return highlighter;
}

/**
 * The highlighted HTML ends up inside `{@html \`…\`}` in the compiled component:
 * braces would open Svelte expressions, and backticks, backslashes and `${`
 * would end or interpolate the template literal. Escaping braces covers `${`.
 */
export function escapeSvelte(html: string): string {
  return html
    .replace(/{/g, '&#123;')
    .replace(/}/g, '&#125;')
    .replace(/`/g, '&#96;')
    .replace(/\\/g, '&#92;');
}

/** An mdsvex `highlight.highlighter` for a Shiki theme; unknown languages render as text. */
export function shikiHighlighter(theme: string = DEFAULT_SHIKI_THEME) {
  return async function highlighter(
    code: string,
    lang: string | null | undefined,
  ): Promise<string> {
    const shiki = await getHighlighter(theme);
    let language = (lang || 'text').toLowerCase();
    try {
      await shiki.loadLanguage(language as BundledLanguage);
    } catch {
      language = 'text';
      await shiki.loadLanguage('text');
    }
    const html = shiki.codeToHtml(code, { lang: language, theme });
    return `{@html \`${escapeSvelte(html)}\`}`;
  };
}
