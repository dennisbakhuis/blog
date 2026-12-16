import { describe, expect, it } from 'vitest';
import { formatDate, formatLongDate, inlineCodeHtml } from './format.js';

describe('formatDate', () => {
  it('formats an ISO date in British short form', () => {
    expect(formatDate('2026-10-09')).toBe('9 Oct 2026');
  });

  it('shows a dash for a missing date', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('')).toBe('—');
  });
});

describe('formatLongDate', () => {
  it('spells out the weekday and month', () => {
    expect(formatLongDate('2026-10-09')).toBe('Friday, 9 October 2026');
  });
});

describe('inlineCodeHtml', () => {
  it('turns backticked spans into code elements', () => {
    expect(inlineCodeHtml('Run `uv run script.py` once')).toBe(
      'Run <code>uv run script.py</code> once',
    );
    expect(inlineCodeHtml('`a` and `b`')).toBe('<code>a</code> and <code>b</code>');
  });

  it('escapes markup inside and outside the code', () => {
    expect(inlineCodeHtml('<b>x</b> & `<i>"y"</i>`')).toBe(
      '&lt;b&gt;x&lt;/b&gt; &amp; <code>&lt;i&gt;&quot;y&quot;&lt;/i&gt;</code>',
    );
  });

  it('leaves an unpaired backtick and empty code alone', () => {
    expect(inlineCodeHtml('a ` b')).toBe('a ` b');
    expect(inlineCodeHtml('a `` b')).toBe('a `` b');
    expect(inlineCodeHtml('')).toBe('');
  });
});
