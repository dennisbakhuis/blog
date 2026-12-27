/** The markdown pipeline as Vite plugins for the consumer's `vite.config.ts`. */
import { readFile } from 'node:fs/promises';
import { external_links } from '@mdsvex/plugin-external-links';
import { mdsvex, type MdsvexOptions } from 'mdsvex';
import type { Plugin } from 'vite';
import { rewriteCrosslinks, type CrosslinkResolvers } from './crosslinks.js';
import { DEFAULT_SHIKI_THEME, shikiHighlighter } from './highlight.js';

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

/** True when a markdown file's frontmatter has `draft: true`. */
export function isDraftSource(content: string): boolean {
  return DRAFT.test(FRONTMATTER.exec(content)?.[1] ?? '');
}

/**
 * The markdown pipeline: mdsvex with Shiki highlighting, the shortcode links
 * and draft stripping. Goes before `sveltekit()` in the Vite plugins.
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
        handler(source, id) {
          if (!crosslinks || !isPost(id)) return null;
          const rewritten = rewriteCrosslinks(source, crosslinks);
          return (
            rewritten && { code: rewritten.toString(), map: rewritten.generateMap({ hires: true }) }
          );
        },
      },
    },
    ...mdsvex(mdsvexOptions),
  ];
}
