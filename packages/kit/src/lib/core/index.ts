/** Pure blog logic: config and URLs, posts, dates, SEO and the post load. Client safe. */
export { createBlog, type Blog, type CreateBlogOptions } from './blog.js';
export {
  DEFAULT_CONFIG,
  DEFAULT_COPY,
  DEFAULT_KINDS,
  DEFAULT_UI,
  createUrls,
  kindDef,
  kindLabel,
  listTitle,
  prefixedTitle,
  resolveConfig,
  type BlogAuthor,
  type BlogConfig,
  type BlogConfigInput,
  type BlogCopy,
  type BlogUiCopy,
  type BlogUrls,
  type ListParams,
  type PostKindDef,
} from './config.js';
export { formatDate, formatLongDate, inlineCodeHtml } from './format.js';
export { loadBlogPost, type BlogListData, type BlogPostData } from './load.js';
export {
  createPosts,
  neighbours,
  type Post,
  type PostLoader,
  type PostLink,
  type PostMeta,
  type PostModule,
  type PostModules,
  type PostSources,
  type PostSummary,
  type Posts,
  type PostNeighbours,
  type TagCount,
} from './posts.js';
export { articleLd, blogPageMeta, jsonLdScript, postMeta, type PageMeta } from './seo.js';
export { KIT_VERSION } from '../version.js';
