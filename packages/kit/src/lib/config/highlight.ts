/**
 * Build-time syntax highlighting for mdsvex code fences via Shiki. Runs only
 * while Vite compiles the markdown, so the grammars never ship to the browser.
 */
import type { Bundle, Highlighter as MdsvexHighlighter } from 'mdsvex';
import {
  createCssVariablesTheme,
  createHighlighter,
  type BundledLanguage,
  type Highlighter,
  type ThemeInput,
} from 'shiki';

/**
 * Colours come from `--blog-code-*` custom properties (defined in `blog.css`), so the
 * code panel follows the host's palette instead of a fixed theme.
 */
export const DEFAULT_SHIKI_THEME = 'css-variables';

const cssVariablesTheme = createCssVariablesTheme({
  name: DEFAULT_SHIKI_THEME,
  variablePrefix: '--blog-code-',
  variableDefaults: {},
  fontStyle: true,
});

function themeInput(theme: string): ThemeInput | string {
  return theme === DEFAULT_SHIKI_THEME ? cssVariablesTheme : theme;
}

function languageOf(lang: string | undefined): string {
  return (lang || 'text').toLowerCase();
}

const highlighters = new Map<string, Promise<Highlighter>>();

function getHighlighter(theme: string): Promise<Highlighter> {
  let highlighter = highlighters.get(theme);
  if (!highlighter) {
    highlighter = createHighlighter({ themes: [themeInput(theme)], langs: [] });
    highlighters.set(theme, highlighter);
    highlighter.catch(() => highlighters.delete(theme));
  }
  return highlighter;
}

/** Shiki makes its `<pre>` focusable, so a wide one scrolls with the keyboard; Svelte would warn. */
const SCROLLABLE = '<!-- svelte-ignore a11y_no_noninteractive_tabindex -->';

/** An mdsvex highlighter and the mdsvex plugin that loads the grammars it needs. */
export type ShikiHighlighter = MdsvexHighlighter & { plugin: Bundle };

/**
 * A Shiki theme for mdsvex: pass the result as `highlight` and its `plugin` in
 * `plugins`. mdsvex highlights synchronously, so the plugin loads the grammar
 * of every fence while the document is parsed. Unknown languages render as text.
 */
export function shikiHighlighter(theme: string = DEFAULT_SHIKI_THEME): ShikiHighlighter {
  let shiki: Highlighter | undefined;

  async function loadLanguage(language: string): Promise<void> {
    shiki = await getHighlighter(theme);
    try {
      await shiki.loadLanguage(language as BundledLanguage);
    } catch {
      await shiki.loadLanguage('text');
    }
  }

  const highlight: MdsvexHighlighter = (code, { lang, inline }) => {
    if (inline) return null;
    if (!shiki) throw new Error('shikiHighlighter: add its `plugin` to the mdsvex plugins');
    const language = languageOf(lang);
    const known = shiki.getLoadedLanguages().includes(language);
    return SCROLLABLE + shiki.codeToHtml(code, { lang: known ? language : 'text', theme });
  };

  return Object.assign(highlight, {
    plugin: {
      name: 'blog-shiki',
      parse: {
        code_fence: {
          parse: (node, ctx) => () =>
            ctx.defer(node, () => loadLanguage(languageOf(node.info?.split(/\s/)[0]))),
        },
      },
    } satisfies Bundle,
  });
}
