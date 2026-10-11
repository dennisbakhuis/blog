/** One blog: its config, its URLs and its posts. */
import {
  createUrls,
  resolveConfig,
  type BlogConfig,
  type BlogConfigInput,
  type BlogUrls,
} from './config.js';
import { createPosts, type PostSources, type Posts } from './posts.js';

export type Blog = {
  config: BlogConfig;
  urls: BlogUrls;
  posts: Posts;
};

export type CreateBlogOptions = {
  /** A full config or a partial one over `DEFAULT_CONFIG`. */
  config?: BlogConfigInput;
  /** The site's compiled markdown modules by kind. */
  sources: PostSources;
  /** Show drafts; pass `dev` from `$app/environment`. */
  includeDrafts?: boolean;
};

export function createBlog({ config, sources, includeDrafts = false }: CreateBlogOptions): Blog {
  const resolved = resolveConfig(config);
  const urls = createUrls(resolved);
  return {
    config: resolved,
    urls,
    posts: createPosts({ sources, urls, includeDrafts, kinds: resolved.kinds }),
  };
}
