/** The markdown pipeline as Vite plugins for the consumer's `vite.config.ts`. */
import { readFile } from 'node:fs/promises';
import { external_links } from '@mdsvex/plugin-external-links';
import { compile, mdsvex, type MdsvexOptions } from 'mdsvex';
import type { Plugin } from 'vite';
import { imagetools } from 'vite-imagetools';
import { isoDate, storyPeriod } from '../core/posts.js';
import { rewriteCrosslinks, type CrosslinkResolvers } from './crosslinks.js';
import { DEFAULT_SHIKI_THEME, shikiHighlighter } from './highlight.js';
import { IMAGE_IMPORT, rewriteImages, type BlogImageOptions } from './images.js';

/** File extensions of posts; add them to the `extensions` of `sveltekit()`. */
export const BLOG_EXTENSIONS = ['.md'];

export type BlogMarkdownOptions = {
  /**
   * Replace posts marked `draft: true` by an empty module (frontmatter `draft: true` only), so
   * a build ships neither their text nor their metadata. Defaults to on in production builds
   * (`NODE_ENV=production`, which `vite build` sets) and off in `vite dev`.
   */
  stripDrafts?: boolean;
  /** Shortcode resolvers, e.g. `{ dive: (ref) => ({ href: `/dive/${ref}` }) }`. */
  crosslinks?: CrosslinkResolvers;
  /**
   * Relative markdown images become AVIF and WebP in several widths, without metadata. `false`
   * leaves them as written.
   */
  images?: BlogImageOptions | false;
  /** A Shiki theme name; `css-variables` by default. */
  shikiTheme?: string;
  /** Extra mdsvex options, spread over the kit's; `plugins` are appended to the kit's. */
  mdsvex?: MdsvexOptions;
};

/** The mdsvex options the kit uses; the cross-links and draft stripping are not among them. */
export function blogMdsvexOptions(options: BlogMarkdownOptions = {}): MdsvexOptions {
  const extra = options.mdsvex ?? {};
  const highlight = shikiHighlighter(options.shikiTheme ?? DEFAULT_SHIKI_THEME);
  return {
    extensions: BLOG_EXTENSIONS,
    highlight,
    smart_punctuation: true,
    import_images: false,
    ...extra,
    plugins: [highlight.plugin, external_links({ rel: 'nofollow' }), ...(extra.plugins ?? [])],
  };
}

const FRONTMATTER = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const DRAFT = /^(?:draft|'draft'|"draft")\s*:\s*(['"]?)(?:true|True|TRUE)\1\s*(?:#.*)?$/m;

/** What a stripped draft compiles from. */
const EMPTY_DRAFT = '---\ndraft: true\n---\n';

const METADATA = /export const metadata = (.*);\n/;

/**
 * Throw, naming the file, on a `date`, `updated` or `period` the loaders would
 * refuse, so that a build stops on it instead of the page that lists the post.
 */
export async function checkFrontmatter(source: string, file: string): Promise<void> {
  const block = FRONTMATTER.exec(source)?.[0];
  if (!block) return;
  let code: string;
  try {
    ({ code } = await compile(block));
  } catch {
    return;
  }
  const json = METADATA.exec(code)?.[1];
  if (!json) return;
  const metadata = JSON.parse(json) as Record<string, unknown>;
  isoDate(metadata.date, file);
  isoDate(metadata.updated, file);
  storyPeriod(metadata.period, file);
}

/** True when a markdown file's frontmatter has `draft: true`. */
export function isDraftSource(content: string): boolean {
  return DRAFT.test(FRONTMATTER.exec(content)?.[1] ?? '');
}

/** The plugin that rewrites images and the one that converts what it imports. */
function imagePlugins(options: BlogImageOptions, isPost: (id: string) => boolean): Plugin[] {
  let fast = false;
  return [
    {
      name: 'blog-kit-images',
      enforce: 'pre',
      configResolved(config) {
        fast = config.command === 'serve';
      },
      transform: {
        order: 'pre',
        async handler(source, id) {
          if (!isPost(id)) return null;
          const onImage = (path: string) => this.addWatchFile(path);
          const rewritten = await rewriteImages(source, { ...options, file: id, fast, onImage });
          return (
            rewritten && { code: rewritten.toString(), map: rewritten.generateMap({ hires: true }) }
          );
        },
      },
    },
    imagetools({ include: IMAGE_IMPORT }) as Plugin,
  ];
}

/**
 * The markdown pipeline: mdsvex with Shiki highlighting, the shortcode links,
 * optimised images and draft stripping. Goes before `sveltekit()` in the Vite plugins.
 */
export function blogMarkdown(options: BlogMarkdownOptions = {}): Plugin[] {
  const mdsvexOptions = blogMdsvexOptions(options);
  const extensions = mdsvexOptions.extensions ?? BLOG_EXTENSIONS;
  const isPost = (id: string) => extensions.some((extension) => id.endsWith(extension));
  const { crosslinks } = options;
  let strip = options.stripDrafts ?? false;

  return [
    {
      name: 'blog-kit',
      enforce: 'pre',
      configResolved(config) {
        strip = options.stripDrafts ?? config.isProduction;
      },
      // Not in `transform`: the source map would keep the draft's text.
      async load(id) {
        if (!strip || !isPost(id)) return null;
        const source = await readFile(id, 'utf8').catch(() => null);
        if (source === null || !isDraftSource(source)) return null;
        this.addWatchFile(id);
        return EMPTY_DRAFT;
      },
      transform: {
        // mdsvex transforms with order `pre` as well, so this one has to match it.
        order: 'pre',
        async handler(source, id) {
          if (!isPost(id)) return null;
          await checkFrontmatter(source, id);
          if (!crosslinks) return null;
          const rewritten = rewriteCrosslinks(source, crosslinks);
          return (
            rewritten && { code: rewritten.toString(), map: rewritten.generateMap({ hires: true }) }
          );
        },
      },
    },
    ...(options.images === false ? [] : imagePlugins(options.images ?? {}, isPost)),
    ...mdsvex(mdsvexOptions),
  ];
}
