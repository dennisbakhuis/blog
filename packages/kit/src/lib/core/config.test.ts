import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONFIG,
  createUrls,
  kindDef,
  kindLabel,
  listTitle,
  prefixedTitle,
  resolveConfig,
} from './config.js';

describe('createUrls', () => {
  const urls = createUrls(DEFAULT_CONFIG);

  it('builds the list with kind before tag and an encoded tag', () => {
    expect(urls.list()).toBe('/blog');
    expect(urls.list({ kind: 'til' })).toBe('/blog?kind=til');
    expect(urls.list({ tag: 'python' })).toBe('/blog?tag=python');
    expect(urls.list({ kind: 'til', tag: 'python' })).toBe('/blog?kind=til&tag=python');
    expect(urls.list({ kind: null, tag: 'a b&c' })).toBe('/blog?tag=a%20b%26c');
  });

  it('builds post and feed paths', () => {
    expect(urls.base).toBe('/blog');
    expect(urls.post('hello')).toBe('/blog/hello');
    expect(urls.post('a b')).toBe('/blog/a%20b');
    expect(urls.list({ kind: 'a&b' })).toBe('/blog?kind=a%26b');
    expect(urls.feed()).toBe('/feed.xml');
  });

  it('follows another mount, with or without a trailing slash', () => {
    const notes = createUrls({ base: '/notes/', feedPath: '/notes/rss.xml' });
    expect(notes.list({ kind: 'til' })).toBe('/notes?kind=til');
    expect(notes.post('a')).toBe('/notes/a');
    expect(notes.feed()).toBe('/notes/rss.xml');
  });

  it('mounts at the root', () => {
    const root = createUrls({ base: '/', feedPath: '/feed.xml' });
    expect(root.base).toBe('/');
    expect(root.list()).toBe('/');
    expect(root.list({ tag: 'x' })).toBe('/?tag=x');
    expect(root.post('a')).toBe('/a');
  });
});

describe('config', () => {
  it('merges a partial config over the defaults, copy key by key', () => {
    const config = resolveConfig({ siteName: 'x', copy: { title: 'Notes' } });
    expect(config.siteName).toBe('x');
    expect(config.base).toBe('/blog');
    expect(config.copy.title).toBe('Notes');
    expect(config.copy.kicker).toBe(DEFAULT_CONFIG.copy.kicker);
    expect(resolveConfig()).toEqual(DEFAULT_CONFIG);
    const ui = resolveConfig({ copy: { ui: { hide: 'Verberg' } } }).copy.ui;
    expect(ui.hide).toBe('Verberg');
    expect(ui.filters).toBe('Filters');
  });

  it('finds kinds and titles', () => {
    expect(kindDef(DEFAULT_CONFIG, 'til')?.plural).toBe('TIL notes');
    expect(kindDef(DEFAULT_CONFIG, null)).toBeUndefined();
    expect(kindLabel(DEFAULT_CONFIG, 'blog')).toBe('Article');
    expect(kindLabel(DEFAULT_CONFIG, 'note')).toBe('note');
    expect(listTitle(DEFAULT_CONFIG, null)).toBe('Writing');
    expect(listTitle(DEFAULT_CONFIG, 'til')).toBe('Today I learned');
    expect(listTitle(DEFAULT_CONFIG, 'blog')).toBe('Writing');
    expect(prefixedTitle(DEFAULT_CONFIG, { kind: 'til', title: 'A' })).toBe('TIL: A');
    expect(prefixedTitle(DEFAULT_CONFIG, { kind: 'blog', title: 'A' })).toBe('A');
    expect(prefixedTitle(DEFAULT_CONFIG, { kind: 'other', title: 'A' })).toBe('A');
  });
});
