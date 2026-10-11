/** Build-time markdown pipeline for `svelte.config.js`. Node only. */
export {
  prettifySlug,
  remarkCrosslinks,
  resolveShortcode,
  splitShortcodes,
  type CrosslinkResolver,
  type CrosslinkResolvers,
  type ResolvedLink,
} from './crosslinks.js';
export { DEFAULT_SHIKI_THEME, shikiHighlighter } from './highlight.js';
export {
  BLOG_EXTENSIONS,
  blogMdsvexOptions,
  blogPreprocess,
  type BlogPreprocessOptions,
} from './preprocess.js';
