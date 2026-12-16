import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const lib = join(process.cwd(), 'src/lib');
const tokens = readFileSync(join(lib, 'styles/tokens.css'), 'utf8');
const utilities = readFileSync(join(lib, 'styles/blog.css'), 'utf8');
const defined = new Set(
  [...tokens.matchAll(/(--blog-[\w-]+):/g), ...utilities.matchAll(/(--blog-code-[\w-]+):/g)].map(
    (m) => m[1],
  ),
);

function sources(): string[] {
  const files = ['styles/blog.css'];
  for (const dir of ['components', 'widgets'])
    for (const f of readdirSync(join(lib, dir)))
      if (f.endsWith('.svelte')) files.push(`${dir}/${f}`);
  return files;
}

describe('token contract', () => {
  it('defines every --blog-* token the styles read, with a host name and a fallback', () => {
    for (const file of sources()) {
      const css = readFileSync(join(lib, file), 'utf8');
      for (const [, name] of css.matchAll(/var\((--blog-[\w-]+)/g)) {
        expect(defined.has(name), `${file} reads ${name}`).toBe(true);
      }
    }
    for (const [, name, host] of tokens.matchAll(/(--blog-[\w-]+):\s*var\((--[\w-]+),/g))
      expect(host.startsWith('--blog-'), `${name} maps to a host token`).toBe(false);
  });

  it('scopes every utility class under .blog', () => {
    const css = readFileSync(join(lib, 'styles/blog.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const selector of css.match(/^[^\s{}][^{]*(?=\s*\{)/gm) ?? [])
      for (const part of selector.split(','))
        expect(
          /^(:where\(\.blog\)$|:where\(:root\)$|:where\(\.blog\) \.blog-|\.blog-[\w.-]+:where\(\.blog\))/.test(
            part.trim(),
          ),
          part,
        ).toBe(true);
  });
});
