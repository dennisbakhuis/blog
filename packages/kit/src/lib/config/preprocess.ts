/** The markdown preprocessor for the consumer's `svelte.config.js`. */
import { mdsvex, type MdsvexOptions } from 'mdsvex';
import type { PreprocessorGroup } from 'svelte/compiler';
import { remarkCrosslinks, type CrosslinkResolvers } from './crosslinks.js';
import { DEFAULT_SHIKI_THEME, shikiHighlighter } from './highlight.js';

/** File extensions of posts; add them to the Svelte config's `extensions`. */
export const BLOG_EXTENSIONS = ['.md'];

export type BlogPreprocessOptions = {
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

/** The mdsvex preprocessor with Shiki highlighting and the shortcode links. */
export function blogPreprocess(options: BlogPreprocessOptions = {}): PreprocessorGroup {
  return mdsvex(blogMdsvexOptions(options)) as PreprocessorGroup;
}
