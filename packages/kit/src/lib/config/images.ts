/**
 * Optimised images in posts. A markdown image with a relative path becomes a
 * `<picture>` (a `<figure>` when it stands alone in its paragraph) whose AVIF
 * and WebP files come from `vite-imagetools` imports, so Vite resizes them,
 * strips their metadata and names them by their content. Runs at build time
 * only.
 */
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import MagicString from 'magic-string';
import { compile, type NodeView } from 'mdsvex';
import sharp from 'sharp';

export type BlogImageOptions = {
  /** Widths in pixels; an image is never enlarged. Defaults to 480, 800 and 1600. */
  widths?: number[];
  /** The `sizes` attribute: how wide an image shows. Defaults to the post's text column. */
  sizes?: string;
};

/** The text column of a post: `--blog-container-narrow` (720px) less its padding. */
export const DEFAULT_IMAGE_SIZES = '(min-width: 720px) 656px, 92vw';
export const DEFAULT_IMAGE_WIDTHS = [480, 800, 1600];

/** The first image is loaded at once when at most this much source text stands before it. */
const NEAR_TOP = 600;
const MARKER = 'blog-image';
/** Ids of the imports this module writes, so that no other image import is touched. */
export const IMAGE_IMPORT = new RegExp(`^[^?]+\\?(?:[^#]*&)?${MARKER}(?:&.*)?$`);

const LOCAL = /^(?![a-z][a-z0-9+.-]*:|\/|#)/i;
const SUPPORTED = /\.(?:avif|jpe?g|png|tiff?|webp)$/i;
const SCRIPT_TAG = /^<script(?:\s+[^\s=>]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*>/;

type Image = {
  start: number;
  end: number;
  src: string;
  alt: string;
  title: string;
  /** The paragraph holding nothing but this image (and a link around it). */
  figure?: { start: number; end: number; href?: string };
};

type Document = { images: Image[]; bodyStart: number; script?: number };

function span(node: NodeView): { start: number; end: number } {
  return { start: node.position!.start.offset, end: node.position!.end!.offset };
}

/** The only child of a node, blank text aside. */
function onlyChild(node: NodeView): NodeView | null {
  let only: NodeView | null = null;
  for (let child = node.first_child; child; child = child.next) {
    if (child.type === 'line_break' || (child.type === 'text' && !child.text_content.trim()))
      continue;
    if (only) return null;
    only = child;
  }
  return only;
}

async function read(source: string): Promise<Document | null> {
  const document: Document = { images: [], bodyStart: 0 };
  const figures = new Map<number, NonNullable<Image['figure']>>();
  function walk(node: NodeView): void {
    if (node.type === 'frontmatter') document.bodyStart = span(node).end;
    if (node.type === 'html' && node.attrs.tag === 'script') {
      const { start, end } = span(node);
      const open = SCRIPT_TAG.exec(source.slice(start, end))?.[0];
      if (open && !/\smodule\b|\scontext=/.test(open)) document.script = start + open.length;
    }
    if (node.type === 'paragraph') {
      const child = onlyChild(node);
      const inner = child?.type === 'link' ? onlyChild(child) : child;
      if (inner?.type === 'image')
        figures.set(span(inner).start, {
          ...span(node),
          href: child?.type === 'link' ? String(child.attrs.href) : undefined,
        });
    }
    if (node.type === 'image') {
      const { start, end } = span(node);
      document.images.push({
        start,
        end,
        src: String(node.attrs.src ?? ''),
        alt: node.text_content.trim(),
        title: String(node.attrs.title ?? '').trim(),
        figure: figures.get(start),
      });
    }
    for (let child = node.first_child; child; child = child.next) walk(child);
  }
  try {
    await compile(source, {
      parse_plugins: [{ document: walk }],
      frontmatter: { parse: () => undefined },
      footnotes: { strict: false },
      strict_directives: false,
      sources: false,
      snippets: false,
    });
  } catch {
    return null;
  }
  return document;
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '{': '&#123;',
  '}': '&#125;',
};

function attribute(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/[&<>"{}]/g, (char) => ENTITIES[char]);
}

/** Plain text for mdsvex to read as text: quotes and dashes keep their smart punctuation. */
function caption(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/[\\`*_[\]~$^|]/g, '\\$&')
    .replace(/[&<>{}]/g, (char) => ENTITIES[char]);
}

/** The widths to make from an image `width` pixels wide: none wider than it is. */
export function imageWidths(width: number, widths: number[] = DEFAULT_IMAGE_WIDTHS): number[] {
  const largest = Math.min(width, Math.max(...widths));
  return [...new Set([...widths.filter((w) => w < largest), largest])].sort((a, b) => a - b);
}

async function orientedWidth(path: string, where: string): Promise<number> {
  try {
    const metadata = await sharp(path).metadata();
    return metadata.autoOrient.width;
  } catch (error) {
    throw new Error(`${where} cannot be read: ${(error as Error).message}`, { cause: error });
  }
}

export type RewriteImagesOptions = BlogImageOptions & {
  /** The post's file, which image paths are relative to. */
  file: string;
  /** Encode as fast as possible, for the dev server. */
  fast?: boolean;
  /** Called with every image file the post uses, also a missing one. */
  onImage?: (path: string) => void;
};

/**
 * The post with its local images rewritten, or null when it has none. Throws,
 * naming the file and line, on an image without alt text and on a local image
 * that is missing or of a kind that cannot be converted. Images with a root or
 * absolute URL are only checked for alt text.
 */
export async function rewriteImages(
  source: string,
  { file, widths, sizes = DEFAULT_IMAGE_SIZES, fast, onImage }: RewriteImagesOptions,
): Promise<MagicString | null> {
  if (!source.includes('![')) return null;
  const text = source.replace(/\r\n?/g, '\n');
  const document = await read(text);
  if (!document?.images.length) return null;

  const out = new MagicString(text);
  const names = new Map<string, string>();
  const statements: string[] = [];

  for (const [index, image] of document.images.entries()) {
    const line = text.slice(0, image.start).split('\n').length;
    const where = `${file}:${line}: image ${JSON.stringify(image.src)}`;
    if (!image.alt)
      throw new Error(`${where} has no alt text; write ![what it shows](${image.src})`);
    if (!LOCAL.test(image.src)) continue;

    const relative = decodeURIComponent(image.src);
    const path = resolve(dirname(file), relative);
    onImage?.(path);
    if (/[?#]/.test(relative) || !SUPPORTED.test(relative))
      throw new Error(`${where} must be a .jpg, .png, .webp, .avif or .tiff file`);
    if (!existsSync(path)) throw new Error(`${where} does not exist (looked for ${path})`);

    let name = names.get(path);
    if (!name) {
      const made = imageWidths(await orientedWidth(path, where), widths);
      const query = `${MARKER}&w=${made.join(';')}&format=avif;webp&as=picture&allowUpscale=true`;
      const specifier = `${relative.startsWith('.') ? '' : './'}${relative}?${query}${fast ? '&effort=min' : ''}`;
      name = `__blogImage${names.size}`;
      names.set(path, name);
      statements.push(`import ${name} from ${JSON.stringify(specifier)};`);
    }

    const eager = index === 0 && image.start - document.bodyStart <= NEAR_TOP;
    const loading = eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
    const title = !image.figure && image.title ? ` title="${attribute(image.title)}"` : '';
    const picture =
      `<picture><source type="image/avif" srcset={${name}.sources.avif} sizes="${attribute(sizes)}" />` +
      `<img src={${name}.img.src} srcset={${name}.sources.webp} sizes="${attribute(sizes)}" ` +
      `width={${name}.img.w} height={${name}.img.h} alt="${attribute(image.alt)}"${title} ${loading} /></picture>`;

    if (!image.figure) {
      out.overwrite(image.start, image.end, picture);
      continue;
    }
    const { start, end, href } = image.figure;
    const linked = href ? `<a href="${attribute(href)}">${picture}</a>` : picture;
    const figcaption = image.title ? `<figcaption>${caption(image.title)}</figcaption>` : '';
    out.overwrite(start, end, `<figure class="blog-figure">${linked}${figcaption}</figure>`);
  }

  if (!statements.length) return null;
  const block = `\n${statements.join('\n')}\n`;
  if (document.script !== undefined) out.appendLeft(document.script, block);
  else out.appendRight(document.bodyStart, `\n<script>${block}</script>\n\n`);
  return out;
}
