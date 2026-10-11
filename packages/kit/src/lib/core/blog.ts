/** One blog: its config, its URLs and its posts. */
import {
  createUrls,
  resolveConfig,
  type BlogConfig,
  type BlogConfigInput,
  type BlogUrls,
} from './config.js';
import {
  createPosts,
  isDraft,
  loadModules,
  locate,
  toPost,
  type Post,
  type PostModule,
  type PostSources,
  type Posts,
} from './posts.js';

export type Blog = {
  config: BlogConfig;
  urls: BlogUrls;
  /** Every post, loading every module once; for server loads, the feed and the sitemap. */
  posts(): Promise<Posts>;
  /** One post by slug, loading only its module; undefined when missing or a hidden draft. */
  post(slug: string): Promise<Post | undefined>;
};

export type CreateBlogOptions = {
  /** A full config or a partial one over `DEFAULT_CONFIG`. */
  config?: BlogConfigInput;
  /** The site's lazy markdown loaders by kind: `{ blog: import.meta.glob('/src/content/blog/*.md') }`. */
  sources: PostSources;
  /** Show drafts; pass `dev` from `$app/environment`. */
  includeDrafts?: boolean;
};

export function createBlog({ config, sources, includeDrafts = false }: CreateBlogOptions): Blog {
  const resolved = resolveConfig(config);
  const urls = createUrls(resolved);
  let all: Promise<Posts> | undefined;

  return {
    config: resolved,
    urls,
    posts() {
      all ??= loadModules(sources).then((modules) =>
        createPosts({ modules, urls, includeDrafts, kinds: resolved.kinds }),
      );
      return all;
    },
    async post(slug) {
      const source = locate(sources, slug);
      if (!source) return undefined;
      const module = (await source.load()) as PostModule;
      if (!includeDrafts && isDraft(module)) return undefined;
      return toPost(source.kind, source.path, module, urls);
    },
  };
}
