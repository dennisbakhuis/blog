/**
 * Remark plugin for mdsvex: `[[kind:ref]]` and `[[kind:ref|custom text]]`
 * shortcodes become links, resolved by the site's own resolvers (e.g. `dive`
 * and `site` into a dive log). Runs at build time only.
 *
 * remark-parse (the version mdsvex bundles) reads `[[dive:409]]` as a shortcut
 * linkReference wrapped in literal brackets, so the plugin first folds those
 * references back into plain text and then rewrites the text.
 */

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
  label?: string;
  referenceType?: string;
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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function kindsPattern(resolvers: CrosslinkResolvers): string {
  return Object.keys(resolvers).map(escapeRegExp).join('|');
}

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
  const kinds = kindsPattern(resolvers);
  if (!kinds) return [{ type: 'text', value }];
  const shortcode = new RegExp(`\\[\\[(${kinds}):([a-z0-9-]+)(?:\\|([^\\]\\n]+))?\\]\\]`, 'gi');
  const out: MdNode[] = [];
  let last = 0;
  for (const match of value.matchAll(shortcode)) {
    const resolved = resolveShortcode(resolvers, match[1], match[2], match[3]);
    if (!resolved) continue;
    const start = match.index ?? 0;
    if (start > last) out.push({ type: 'text', value: value.slice(last, start) });
    out.push({
      type: 'link',
      url: resolved.href,
      title: null,
      children: [{ type: 'text', value: resolved.text }],
    });
    last = start + match[0].length;
  }
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}

/** Remark plugin factory for mdsvex's `remarkPlugins`: `remarkPlugins: [remarkCrosslinks(resolvers)]`. */
export function remarkCrosslinks(resolvers: CrosslinkResolvers = {}) {
  const kinds = kindsPattern(resolvers);
  const label = new RegExp(`^(${kinds}):[a-z0-9-]+(\\|[^\\]\\n]+)?$`, 'i');

  function isShortcodeReference(node: MdNode): boolean {
    return (
      node.type === 'linkReference' &&
      node.referenceType === 'shortcut' &&
      typeof node.label === 'string' &&
      label.test(node.label)
    );
  }

  function rewrite(children: MdNode[]): MdNode[] {
    const merged: MdNode[] = [];
    for (const child of children) {
      const node = isShortcodeReference(child)
        ? { type: 'text', value: `[${child.label ?? ''}]` }
        : child;
      const prev = merged[merged.length - 1];
      if (node.type === 'text' && prev?.type === 'text') {
        prev.value = `${prev.value ?? ''}${node.value ?? ''}`;
      } else {
        merged.push(node.type === 'text' ? { ...node } : node);
      }
    }
    return merged.flatMap((node) =>
      node.type === 'text' && node.value?.includes('[[')
        ? splitShortcodes(node.value, resolvers)
        : [node],
    );
  }

  function walk(node: MdNode): void {
    if (!node.children || node.type === 'link' || node.type === 'linkReference') return;
    node.children = rewrite(node.children);
    for (const child of node.children) walk(child);
  }

  return function crosslinks() {
    return (tree: MdNode) => {
      if (kinds) walk(tree);
    };
  };
}
