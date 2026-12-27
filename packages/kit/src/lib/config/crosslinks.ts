/**
 * `[[kind:ref]]` and `[[kind:ref|custom text]]` shortcodes in posts become
 * links, resolved by the site's own resolvers (e.g. `dive` and `site` into a
 * dive log). Runs at build time only.
 *
 * The shortcodes are rewritten to markdown links before mdsvex reads the post.
 * Its parser gives brackets inside link text and markup inside the custom text
 * a meaning of their own, so by the time a parse plugin runs the shortcode is
 * no longer in one piece.
 */
import MagicString from 'magic-string';
import { compile, type NodeView } from 'mdsvex';

/** A resolved link; `text` falls back to the custom text, then the prettified ref. */
export type ResolvedLink = { href: string; text?: string };

/** Resolves one ref (`409`, `mex-mayan-blue`) to a link, or null when it is malformed. */
export type CrosslinkResolver = (ref: string, text: string | undefined) => ResolvedLink | null;

/** Resolvers by shortcode kind; kinds without one are left as they are. */
export type CrosslinkResolvers = Record<string, CrosslinkResolver>;

export type MdNode = {
  type: string;
  value?: string;
  url?: string;
  title?: string | null;
  children?: MdNode[];
};

/** Turn a slug into a readable name: `mex-mayan-blue` → `Mex Mayan Blue`. */
export function prettifySlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const SHORTCODE = /\[\[([^[\]|\n]+):([a-z0-9-]+)(?:\|([^\]\n]+))?\]\]/gi;

function resolverFor(resolvers: CrosslinkResolvers, kind: string): CrosslinkResolver | undefined {
  const key = Object.keys(resolvers).find((k) => k.toLowerCase() === kind.toLowerCase());
  return key === undefined ? undefined : resolvers[key];
}

/**
 * Resolve one shortcode to its href and link text, or null when the kind has
 * no resolver or the resolver rejects the ref. Custom text wins, then the
 * resolver's text, then the prettified lower-cased ref. Custom text is plain
 * text: markdown inside it is not parsed. Shortcodes inside existing links and
 * code are left alone.
 */
export function resolveShortcode(
  resolvers: CrosslinkResolvers,
  kind: string,
  ref: string,
  text: string | undefined,
): { href: string; text: string } | null {
  const resolver = resolverFor(resolvers, kind);
  if (!resolver) return null;
  const custom = text?.trim() || undefined;
  const link = resolver(ref, custom);
  if (!link) return null;
  return { href: link.href, text: custom || link.text || prettifySlug(ref.toLowerCase()) };
}

/** Split a string into text and link nodes. */
export function splitShortcodes(value: string, resolvers: CrosslinkResolvers): MdNode[] {
  const out: MdNode[] = [];
  let last = 0;
  for (const match of value.matchAll(SHORTCODE)) {
    const resolved = resolveShortcode(resolvers, match[1], match[2], match[3]);
    if (!resolved) continue;
    const start = match.index;
    if (start > last) out.push({ type: 'text', value: value.slice(last, start) });
    out.push({
      type: 'link',
      url: resolved.href,
      title: null,
      children: [{ type: 'text', value: resolved.text }],
    });
    last = start + match[0].length;
  }
  if (last < value.length || !out.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}

/** A stretch of the source that reads as text; `linked` when it cannot hold a link. */
type TextRange = { start: number; end: number; linked: boolean };

/** Nodes and typed HTML elements whose text keeps its shortcodes: links and code. */
const CLOSED_NODES = new Set(['link', 'image']);
const CLOSED_TAGS = new Set(['a', 'code', 'kbd', 'samp', 'var', 'tt']);

function isClosed(node: NodeView): boolean {
  return CLOSED_NODES.has(node.type) || (node.type === 'html' && CLOSED_TAGS.has(node.attrs.tag));
}

/**
 * Where the source holds text, as mdsvex's own parser sees it. Code, URLs,
 * attributes and expressions are in no range. A source mdsvex rejects gives
 * none, so that its own compile reports the error.
 */
function textRanges(source: string): TextRange[] {
  const ranges: TextRange[] = [];
  function walk(node: NodeView, linked: boolean): void {
    const position = node.type === 'text' ? node.position : undefined;
    if (position?.end)
      ranges.push({ start: position.start.offset, end: position.end.offset, linked });
    const inside = linked || isClosed(node);
    for (let child = node.first_child; child; child = child.next) walk(child, inside);
  }
  try {
    compile(source, {
      parse_plugins: [{ document: (root) => walk(root, false) }],
      frontmatter: { parse: () => undefined },
      footnotes: { strict: false },
      strict_directives: false,
      sources: false,
      snippets: false,
    });
  } catch {
    return [];
  }
  return ranges;
}

/** Backslash-escape everything markdown or Svelte could read; character references stay. */
function escapeMarkdown(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/[!-%'-/:-@[-`{-~]/g, '\\$&');
}

function markdownLink({ href, text }: { href: string; text: string }): string {
  return `[${escapeMarkdown(text)}](<${href.replace(/[\\<>{}]/g, '\\$&')}>)`;
}

function isEscaped(source: string, at: number): boolean {
  let slashes = 0;
  while (source[at - 1 - slashes] === '\\') slashes++;
  return slashes % 2 === 1;
}

/**
 * The source with its shortcodes rewritten, or null when there is nothing to
 * do. Line ends come out as `\n`. Shortcodes in code stay as they are, and so
 * do an escaped `\[[dive:1]]` and one inside link text, whose brackets are
 * escaped to keep the link around it whole.
 */
export function rewriteCrosslinks(
  source: string,
  resolvers: CrosslinkResolvers,
): MagicString | null {
  if (!source.includes('[[') || !Object.keys(resolvers).length) return null;
  const text = source.replace(/\r\n?/g, '\n');
  // Letters in place of the shortcodes: same offsets, no markup of their own.
  const ranges = textRanges(text.replace(SHORTCODE, (match) => 'x'.repeat(match.length)));
  const rangeAt = (start: number, end: number) =>
    ranges.find((range) => range.start <= start && end <= range.end);

  const out = new MagicString(text);
  let rewritten = 0;
  for (const match of text.matchAll(SHORTCODE)) {
    const start = match.index;
    const end = start + match[0].length;
    const range = rangeAt(start, end);
    if (!range || isEscaped(text, start)) continue;
    if (range.linked) {
      out.overwrite(start, start + 2, '\\[\\[').overwrite(end - 2, end, '\\]\\]');
      continue;
    }
    const resolved = resolveShortcode(resolvers, match[1], match[2], match[3]);
    if (!resolved) continue;
    // `!` or `]` in front would make the link an image or a reference.
    const before = start - 1;
    if (
      before >= rewritten &&
      /[!\]]/.test(text[before]) &&
      rangeAt(before, start) &&
      !isEscaped(text, before)
    )
      out.appendLeft(before, '\\');
    out.overwrite(start, end, markdownLink(resolved));
    rewritten = end;
  }
  return out.hasChanged() ? out : null;
}

/**
 * The cross-links as a function over a post's source, for a pipeline of your
 * own: `compile(remarkCrosslinks(resolvers)(source))`. `blogMarkdown` runs it for you.
 */
export function remarkCrosslinks(resolvers: CrosslinkResolvers = {}) {
  return (source: string): string => rewriteCrosslinks(source, resolvers)?.toString() ?? source;
}
