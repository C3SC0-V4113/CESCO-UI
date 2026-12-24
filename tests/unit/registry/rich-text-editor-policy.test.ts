import { Schema } from '@tiptap/pm/model';
import { describe, expect, it } from 'vitest';

import {
  isRichTextDocEmpty,
  normalizeRichTextFeatures,
  richTextAriaKeyShortcuts,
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
    expect(normalizeRichTextFeatures(undefined)).toEqual([]);
    expect(normalizeRichTextFeatures(['bold', 'heading'])).toEqual(['bold']);
    expect(unknownRichTextFeatures(['bold', 'heading', 'link'])).toEqual(['heading', 'link']);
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
