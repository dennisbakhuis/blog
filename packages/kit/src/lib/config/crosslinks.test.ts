// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { compile } from 'mdsvex';
import {
  prettifySlug,
  remarkCrosslinks,
  resolveShortcode,
  splitShortcodes,
  type CrosslinkResolvers,
} from './crosslinks.js';

const resolvers: CrosslinkResolvers = {
  dive: (ref) => {
    if (!/^\d+$/.test(ref)) return null;
    const number = String(Number(ref));
    return { href: `/dive/${number}`, text: `dive #${number}` };
  },
  site: (ref) => ({ href: `/dive/sites/${ref.toLowerCase()}` }),
};

async function render(source: string, using: CrosslinkResolvers = resolvers): Promise<string> {
  return compile(remarkCrosslinks(using)(source)).code;
}

describe('crosslinks', () => {
  it('prettifies slugs', () => {
    expect(prettifySlug('mex-mayan-blue')).toBe('Mex Mayan Blue');
    expect(prettifySlug('zeelandbrug')).toBe('Zeelandbrug');
    expect(prettifySlug('a--b-')).toBe('A B');
  });

  it('resolves through the resolvers, custom text first', () => {
    expect(resolveShortcode(resolvers, 'dive', '409', undefined)).toEqual({
      href: '/dive/409',
      text: 'dive #409',
    });
    expect(resolveShortcode(resolvers, 'DIVE', '0409', ' the cold one ')).toEqual({
      href: '/dive/409',
      text: 'the cold one',
    });
    expect(resolveShortcode(resolvers, 'dive', 'abc', undefined)).toBeNull();
    expect(resolveShortcode(resolvers, 'site', 'Mex-Mayan-Blue', undefined)).toEqual({
      href: '/dive/sites/mex-mayan-blue',
      text: 'Mex Mayan Blue',
    });
    expect(resolveShortcode(resolvers, 'site', 'a', '  ')).toEqual({
      href: '/dive/sites/a',
      text: 'A',
    });
    expect(resolveShortcode(resolvers, 'gear', 'fins', undefined)).toBeNull();
  });

  it('splits text into text and link nodes', () => {
    const nodes = splitShortcodes('a [[dive:1]] b [[dive:x]] [[site:foo|Foo]]', resolvers);
    expect(nodes.map((n) => n.type)).toEqual(['text', 'link', 'text', 'link']);
    expect(nodes[1]).toMatchObject({ url: '/dive/1', children: [{ value: 'dive #1' }] });
    expect(nodes[2].value).toBe(' b [[dive:x]] ');
    expect(nodes[3]).toMatchObject({ url: '/dive/sites/foo', children: [{ value: 'Foo' }] });
    expect(splitShortcodes('plain', resolvers)).toEqual([{ type: 'text', value: 'plain' }]);
    expect(splitShortcodes('[[dive:1]]', {})).toEqual([{ type: 'text', value: '[[dive:1]]' }]);
  });

  it('rewrites shortcodes in compiled markdown', async () => {
    const html = await render(
      'See [[dive:409]], [[site:mex-mayan-blue]] and [[dive:12|my first]].',
    );
    expect(html).toContain('<a href="/dive/409">dive #409</a>');
    expect(html).toContain('<a href="/dive/sites/mex-mayan-blue">Mex Mayan Blue</a>');
    expect(html).toContain('<a href="/dive/12">my first</a>');
    expect(html).not.toContain('[[');
  });

  it('leaves code, ordinary links and unknown kinds alone', async () => {
    const html = await render(
      'Code `[[dive:1]]`, a [link](/x), [[gear:fins]] and [[dive:1]] in **bold [[site:a-b]]**.',
    );
    expect(html).toContain('<code>[[dive:1]]</code>');
    expect(html).toContain('<a href="/x">link</a>');
    expect(html).toContain('[[gear:fins]]');
    expect(html).toContain('<a href="/dive/1">dive #1</a>');
    expect(html).toContain('<strong>bold <a href="/dive/sites/a-b">A B</a></strong>');
  });

  it('keeps custom text as plain text', async () => {
    const html = await render('A [[dive:1|*not emphasis*]] here.');
    expect(html).toContain('<a href="/dive/1">*not emphasis*</a>');
  });

  it('leaves a shortcode inside link text alone', async () => {
    const html = await render('See [the [[dive:1]] story](/story).');
    expect(html).toContain('<a href="/story">');
    expect(html).not.toContain('href="/dive/1"');
  });

  it('does nothing without resolvers', async () => {
    const html = await render('A [[dive:1]] here.', {});
    expect(html).toContain('[[dive:1]]');
    expect(html).not.toContain('<a');
  });

  it('escapes regex characters in kind names', async () => {
    const html = await render('[[a.b:1]] and [[axb:1]]', {
      'a.b': (ref) => ({ href: `/x/${ref}` }),
    });
    expect(html).toContain('<a href="/x/1">1</a>');
    expect(html).toContain('[[axb:1]]');
  });

  it('leaves fences, attributes, expressions and escaped brackets alone', async () => {
    const source =
      '```\n[[dive:1]]\n```\n\n<b title="[[dive:1]]">x</b> {"[[dive:1]]"} \\[[dive:1]]';
    expect(remarkCrosslinks(resolvers)(source)).toBe(source);
  });

  it('works in headings, lists, tables and emphasis', async () => {
    const link = '<a href="/dive/1">one</a>';
    expect(await render('# Dive [[dive:1|one]]')).toContain(`<h1>Dive ${link}</h1>`);
    expect(await render('- [[dive:1|one]]')).toContain(`<li>${link}</li>`);
    expect(await render('| a |\n| - |\n| [[dive:1|one]] |')).toContain(`<td>${link}</td>`);
    expect(await render('_[[dive:1|one]]_')).toContain(`<em>${link}</em>`);
  });

  it('is not changed by the punctuation around it', async () => {
    expect(await render('Wow![[dive:1|one]]')).toContain('Wow!<a href="/dive/1">one</a>');
    expect(await render('[x][[dive:1|one]]')).toContain('[x]<a href="/dive/1">one</a>');
    expect(await render('[[gear:x]][[dive:1|one]]')).toContain(
      '[[gear:x]]<a href="/dive/1">one</a>',
    );
    expect(await render('[[dive:1|a]][[dive:2|b]]')).toContain(
      '<a href="/dive/1">a</a><a href="/dive/2">b</a>',
    );
  });

  it('shows markup, code and quotes in custom text as typed', async () => {
    const html = await render('[[dive:1|<b> `x` "y" -- it_is ~z~ 1^2^]]');
    expect(html).toContain('<a href="/dive/1">&lt;b&gt; `x` &quot;y&quot; -- it_is ~z~ 1^2^</a>');
  });

  it('leaves the post to mdsvex when it does not parse', () => {
    const source = '[[dive:1]] and [a][missing]';
    expect(remarkCrosslinks(resolvers)(source)).toBe(source);
  });

  it('keeps hrefs whole', async () => {
    const html = await render('[[q:1]]', { q: () => ({ href: '/a b(c)?x={y}&z=1' }) });
    expect(html).toContain('<a href="/a b(c)?x=&#123;y&#125;&amp;z=1">1</a>');
  });
});
