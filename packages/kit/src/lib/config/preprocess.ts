/** The markdown preprocessor for the consumer's `svelte.config.js`. */
import { mdsvex, type MdsvexOptions } from 'mdsvex';
import type { PreprocessorGroup } from 'svelte/compiler';
import { remarkCrosslinks, type CrosslinkResolvers } from './crosslinks.js';
import { DEFAULT_SHIKI_THEME, shikiHighlighter } from './highlight.js';

/** File extensions of posts; add them to the Svelte config's `extensions`. */
export const BLOG_EXTENSIONS = ['.md'];

export type BlogPreprocessOptions = {
  /**
   * Replace posts marked `draft: true` by an empty module (frontmatter `draft: true` only), so
   * a build ships neither their text nor their metadata. Defaults to on in production builds
   * (`NODE_ENV=production`, which `vite build` sets) and off in `vite dev`.
   */
  stripDrafts?: boolean;
  /** Shortcode resolvers, e.g. `{ dive: (ref) => ({ href: `/dive/${ref}` }) }`. */
  crosslinks?: CrosslinkResolvers;
  /** A Shiki theme name; `github-dark-default` by default. */
  shikiTheme?: string;
  /** Extra mdsvex options; `remarkPlugins` are appended to the kit's. */
  mdsvex?: Partial<MdsvexOptions>;
};

/** The mdsvex options the kit uses, before any overrides. */
export function blogMdsvexOptions(options: BlogPreprocessOptions = {}): MdsvexOptions {
  const extra = options.mdsvex ?? {};
  return {
    extensions: BLOG_EXTENSIONS,
    highlight: { highlighter: shikiHighlighter(options.shikiTheme ?? DEFAULT_SHIKI_THEME) },
    ...extra,
    remarkPlugins: [
      ...(options.crosslinks ? [remarkCrosslinks(options.crosslinks)] : []),
      ...(extra.remarkPlugins ?? []),
    ],
  };
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

/** True when a markdown file's frontmatter has `draft: true`. */
export function isDraftSource(content: string): boolean {
  const frontmatter = FRONTMATTER.exec(content)?.[1] ?? '';
  return /^draft:\s*(true|'true'|"true")\s*(#.*)?$/m.test(frontmatter);
}

/** The mdsvex preprocessor with Shiki highlighting, the shortcode links and draft stripping. */
export function blogPreprocess(options: BlogPreprocessOptions = {}): PreprocessorGroup {
  const strip = options.stripDrafts ?? process.env.NODE_ENV === 'production';
  // mdsvex types its return as its own `Preprocessor`, which is structurally a PreprocessorGroup.
  const md = mdsvex(blogMdsvexOptions(options)) as PreprocessorGroup;
  if (!strip) return md;
  return {
    name: 'blog-kit',
    markup: (input) =>
      md.markup?.(
        isDraftSource(input.content) && BLOG_EXTENSIONS.some((ext) => input.filename?.endsWith(ext))
          ? { ...input, content: '---\ndraft: true\n---\n' }
          : input,
      ),
  };
}
