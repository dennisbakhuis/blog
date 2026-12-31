/** Build-time markdown pipeline for `vite.config.ts`. Node only. */
export {
  prettifySlug,
  remarkCrosslinks,
  resolveShortcode,
  splitShortcodes,
  type CrosslinkResolver,
  type CrosslinkResolvers,
  type ResolvedLink,
} from './crosslinks.js';
export { DEFAULT_IMAGE_SIZES, DEFAULT_IMAGE_WIDTHS, type BlogImageOptions } from './images.js';
export { DEFAULT_SHIKI_THEME, shikiHighlighter, type ShikiHighlighter } from './highlight.js';
export {
  BLOG_EXTENSIONS,
  blogMarkdown,
  blogMdsvexOptions,
  type BlogMarkdownOptions,
} from './markdown.js';
