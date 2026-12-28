import { Schema } from '@tiptap/pm/model';
import { describe, expect, it } from 'vitest';

import {
  RICH_TEXT_FEATURES,
  isAllowedRichTextUri,
  isRichTextDocEmpty,
  normalizeRichTextFeatures,
  normalizeRichTextLinkInput,
  richTextAriaKeyShortcuts,
  richTextCodePointBoundary,
  richTextGraphemeBoundary,
  richTextShortcutKeys,
  unknownRichTextFeatures,
} from '@/registry/shared/lib/rich-text-editor';

const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: { group: 'block', content: 'inline*' },
    text: { group: 'inline' },
    image: { group: 'inline', inline: true, atom: true },
  },
});

function doc(...paragraphs: (string | null)[]) {
  return schema.node(
    'doc',
    null,
    paragraphs.map((text) =>
      schema.node('paragraph', null, text === null ? [] : [schema.text(text)])
    )
  );
}

describe('rich text feature policy', () => {
  it('orders, deduplicates and drops unknown features', () => {
    expect(normalizeRichTextFeatures(['italic', 'bold', 'italic'])).toEqual(['bold', 'italic']);
    expect(normalizeRichTextFeatures(['history', 'bold'])).toEqual(['bold', 'history']);
    expect(normalizeRichTextFeatures(undefined)).toEqual([...RICH_TEXT_FEATURES]);
    expect(normalizeRichTextFeatures([])).toEqual([]);
    expect(normalizeRichTextFeatures(['bold', 'table'])).toEqual(['bold']);
    expect(unknownRichTextFeatures(['bold', 'table', 'image'])).toEqual(['table', 'image']);
    expect(normalizeRichTextFeatures(['link', 'heading', 'bulletList', 'bold'])).toEqual([
      'bold',
      'bulletList',
      'heading',
      'link',
    ]);
  });

  it('gives the same list for a different order', () => {
    expect(normalizeRichTextFeatures(['code', 'bold']).join()).toBe(
      normalizeRichTextFeatures(['bold', 'code']).join()
    );
  });
});

describe('rich text emptiness', () => {
  it.each([
    ['no paragraph text', doc(null)],
    ['several empty paragraphs', doc(null, null, null)],
    ['whitespace only', doc('   ', ' ')],
  ])('treats %s as empty', (_name, value) => {
    expect(isRichTextDocEmpty(value)).toBe(true);
  });

  it.each([
    ['text', doc('a')],
    ['text after empty paragraphs', doc(null, ' a ')],
    [
      'a leaf node',
      schema.node('doc', null, [schema.node('paragraph', null, [schema.node('image')])]),
    ],
  ])('treats %s as content', (_name, value) => {
    expect(isRichTextDocEmpty(value)).toBe(false);
  });
});

describe('rich text shortcuts', () => {
  it('shows platform keys and spells aria-keyshortcuts with Control or Meta', () => {
    expect(richTextShortcutKeys('bold', false)).toEqual(['Ctrl', 'B']);
    expect(richTextShortcutKeys('strike', true)).toEqual(['⌘', '⇧', 'S']);
    expect(richTextAriaKeyShortcuts('bold', false)).toBe('Control+B');
    expect(richTextAriaKeyShortcuts('redo', true)).toBe('Meta+Shift+Z');
    expect(richTextAriaKeyShortcuts('underline', false)).not.toContain('Mod');
  });
});

describe('rich text block shortcuts', () => {
  it('shows the keys of the blocks, headings and link', () => {
    expect(richTextShortcutKeys('bulletList', false)).toEqual(['Ctrl', 'Shift', '8']);
    expect(richTextShortcutKeys('heading2', true)).toEqual(['⌘', '⌥', '2']);
    expect(richTextShortcutKeys('heading1', false)).toEqual(['Ctrl', 'Alt', '1']);
    expect(richTextAriaKeyShortcuts('blockquote', false)).toBe('Control+Shift+B');
    expect(richTextAriaKeyShortcuts('link', true)).toBe('Meta+K');
  });
});

describe('rich text link policy', () => {
  it.each([
    'http://example.com',
    'https://example.com/a?b=1#c',
    'HTTPS://EXAMPLE.COM',
    'mailto:me@example.com',
    'https://localhost:3000/x',
  ])('allows %s', (url) => {
    expect(isAllowedRichTextUri(url)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    ' javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    '\u0001javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'ftp://example.com',
    'tel:+123',
    '//example.com',
    '/relative',
    'example.com',
    '',
    'https://',
    'mailto:',
    'https://exa mple.com',
    'http://exa\tmple.com',
    'mail\u200bto:team@example.com',
    '\u200bmailto:team@example.com',
    'mailto\u200b:team@example.com',
    'https:example.test',
    'http:example.test',
    'https:/example.test',
    'https:\\\\example.test',
    'https\u00ad://example.com',
    'https://exam\u200bple.com',
    'https://example.com/\u202e',
    'https://example.com\u00a0',
    'https://example.com\u2028',
    'ja\u2060vascript:alert(1)',
  ])('refuses %j', (url) => {
    expect(isAllowedRichTextUri(url)).toBe(false);
  });

  it('refuses a missing address', () => {
    expect(isAllowedRichTextUri(null)).toBe(false);
    expect(isAllowedRichTextUri(undefined)).toBe(false);
  });

  it.each([
    '\u2028https://example.com',
    'https://example.com\ufeff',
    '\u00a0https://example.com',
    '\thttps://example.com',
    'example.com\u2028',
    '\u200bexample.com',
  ])('refuses invisible or separator characters at the edges of %j', (typed) => {
    expect(normalizeRichTextLinkInput(typed)).toEqual({ ok: false });
  });

  it('trims only ordinary spaces at the edges', () => {
    expect(normalizeRichTextLinkInput('   https://example.com   ')).toEqual({
      ok: true,
      href: 'https://example.com',
    });
  });

  it('normalizes what the user typed', () => {
    expect(normalizeRichTextLinkInput('  https://example.com  ')).toEqual({
      ok: true,
      href: 'https://example.com',
    });
    // Stored as typed, so applying an address again changes nothing.
    expect(normalizeRichTextLinkInput('HTTPS://Example.COM:443/a')).toEqual({
      ok: true,
      href: 'HTTPS://Example.COM:443/a',
    });
    expect(normalizeRichTextLinkInput('example.com/path')).toEqual({
      ok: true,
      href: 'https://example.com/path',
    });
    expect(normalizeRichTextLinkInput('mailto:me@example.com')).toEqual({
      ok: true,
      href: 'mailto:me@example.com',
    });
    for (const bad of [
      '',
      '   ',
      'javascript:alert(1)',
      'data:text/html;base64,AAAA',
      '//evil.example',
      '/path',
      '#anchor',
      'two words.com',
      'localhost:3000',
      'ftp://example.com',
      'https:example.test',
      'mail\u200bto:team@example.com',
      'example\u200b.com',
    ]) {
      expect(normalizeRichTextLinkInput(bad)).toEqual({ ok: false });
    }
  });
});

describe('richTextGraphemeBoundary', () => {
  it('moves a cut back to the start of the cluster it falls in', () => {
    expect(richTextGraphemeBoundary('abc', 2)).toBe(2);
    expect(richTextGraphemeBoundary('ab\u{1F600}', 3)).toBe(2);
    expect(richTextGraphemeBoundary('ab\u{1F600}', 4)).toBe(4);
    // A joined family is one cluster of eight units.
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
    expect(richTextGraphemeBoundary(`a${family}`, 5)).toBe(1);
    // A letter with a combining mark stays whole.
    expect(richTextGraphemeBoundary('e\u0301x', 1)).toBe(0);
    expect(richTextGraphemeBoundary('abc', 0)).toBe(0);
    expect(richTextGraphemeBoundary('abc', 9)).toBe(3);
  });

  it('has a whole code point fallback for engines without Intl.Segmenter', () => {
    expect(richTextCodePointBoundary('ab\u{1F600}', 3)).toBe(2);
    expect(richTextCodePointBoundary('ab\u{1F600}', 2)).toBe(2);
    expect(richTextCodePointBoundary('ab\u{1F600}', 4)).toBe(4);
  });
});
