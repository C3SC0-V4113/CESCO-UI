// HTML input on purpose: jsdom has no real typing, so the bubble menu tests seed the document with
// defaultValue or value, and the limit tests hand text to the editor as transactions. Typing is
// covered by the e2e specs.
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Fragment, Slice } from '@tiptap/pm/model';
import { useEffect } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import * as AriaEditor from '@/registry/bases/aria/rich-text-editor/rich-text-editor';
import * as BaseEditor from '@/registry/bases/base/rich-text-editor/rich-text-editor';
import * as RadixEditor from '@/registry/bases/radix/rich-text-editor/rich-text-editor';
import { useRichTextEditorContext } from '@/registry/shared/components/rich-text-editor';
import {
  DEFAULT_RICH_TEXT_EDITOR_LABELS,
  richTextCountLevel,
} from '@/registry/shared/lib/rich-text-editor';

configure({ testIdAttribute: 'data-slot' });

type Parts = typeof BaseEditor;
const bases: [string, Parts][] = [
  ['base', BaseEditor],
  ['radix', RadixEditor as unknown as Parts],
  ['aria', AriaEditor as unknown as Parts],
];
type RootProps = Omit<Parameters<Parts['RichTextEditorRoot']>[0], 'children'>;

beforeAll(() => {
  // Radix measures its tooltip with a ResizeObserver, which jsdom does not have.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const empty = { length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] };
  Range.prototype.getClientRects = () => empty as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// jsdom cannot type into a contenteditable, so the tests hand text to the editor as transactions,
// which pass through the same filters as typed and pasted text.
type Editor = ReturnType<typeof useRichTextEditorContext>['editor'];
const editors = new Map<string, NonNullable<Editor>>();
const resets = new Map<string, () => void>();

function Probe({ name }: { name: string }) {
  const { editor, reset } = useRichTextEditorContext();
  useEffect(() => {
    if (editor) editors.set(name, editor);
    resets.set(name, reset);
    return () => {
      editors.delete(name);
      resets.delete(name);
    };
  }, [editor, name, reset]);
  return null;
}

function editorOf(editable: HTMLElement) {
  return editors.get(editable.getAttribute('aria-label')!)!;
}

/** Inserts one character at a time, the way typing does. */
async function type(editable: HTMLElement, text: string) {
  const editor = editorOf(editable);
  await act(async () => {
    editor.commands.focus('end');
    for (const character of text) editor.view.dispatch(editor.state.tr.insertText(character));
  });
}

async function paste(editable: HTMLElement, text: string) {
  const editor = editorOf(editable);
  await act(async () => {
    editor.view.dispatch(editor.state.tr.insertText(text).setMeta('paste', true));
  });
}

async function backspace(editable: HTMLElement, times: number) {
  const editor = editorOf(editable);
  await act(async () => {
    for (let index = 0; index < times; index += 1) {
      const { from } = editor.state.selection;
      editor.view.dispatch(editor.state.tr.delete(from - 1, from));
    }
  });
}

/** Selects the characters of the first paragraph the way a drag in the text would. */
async function select(editable: HTMLElement, from: number, to: number, delay = 250) {
  const walker = document.createTreeWalker(editable, NodeFilter.SHOW_TEXT);
  const node = walker.nextNode()!;
  await act(async () => {
    editable.focus();
    const range = document.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
    await wait(delay);
  });
}

describe('richTextCountLevel', () => {
  it('is none without a limit, near from 90% and full at the limit and over', () => {
    expect(richTextCountLevel(99, null)).toBe('none');
    expect(richTextCountLevel(5, 0)).toBe('none');
    expect(richTextCountLevel(17, 20)).toBe('none');
    expect(richTextCountLevel(18, 20)).toBe('near');
    expect(richTextCountLevel(19, 20)).toBe('near');
    expect(richTextCountLevel(20, 20)).toBe('full');
    expect(richTextCountLevel(26, 20)).toBe('full');
    // 4 of 5 is 80%, so the next step is the limit itself.
    expect(richTextCountLevel(4, 5)).toBe('none');
  });

  it('has an English default for every count string', () => {
    const info = { count: 1, limit: 2, remaining: 1, mode: 'words' as const };
    expect(DEFAULT_RICH_TEXT_EDITOR_LABELS.count(info)).toBe('1 / 2 words');
    expect(DEFAULT_RICH_TEXT_EDITOR_LABELS.countNearLimit(info)).toBe('1 word remaining');
    expect(DEFAULT_RICH_TEXT_EDITOR_LABELS.countAtLimit(info)).toBe('Limit of 2 words reached');
    expect(DEFAULT_RICH_TEXT_EDITOR_LABELS.bubbleMenu).toBe('Selection formatting');
  });
});

function CountHarness({
  parts,
  limit,
  mode,
  children,
  name = 'Notes',
  ...props
}: RootProps & {
  parts: Parts;
  limit?: number;
  mode?: 'characters' | 'words';
  name?: string;
  children?: Parameters<Parts['RichTextEditorCharacterCount']>[0]['children'];
}) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorCharacterCount } = parts;
  return (
    <RichTextEditorRoot {...props}>
      <RichTextEditorContent aria-label={name} />
      <Probe name={name} />
      <RichTextEditorCharacterCount limit={limit} mode={mode}>
        {children}
      </RichTextEditorCharacterCount>
    </RichTextEditorRoot>
  );
}

async function textbox(name = 'Notes') {
  return screen.findByRole('textbox', { name });
}
const countText = () => screen.getByTestId('rich-text-editor-character-count-text');
const status = () => screen.getByTestId('rich-text-editor-character-count-status');

describe.each(bases)('%s character count', (_name, parts) => {
  it('renders plain text and a separate status region', async () => {
    render(<CountHarness parts={parts} limit={10} />);
    await textbox();
    await waitFor(() => expect(countText().textContent).toBe('0 / 10 characters'));
    expect(status().getAttribute('role')).toBe('status');
    expect(status().textContent).toBe('');
    expect(within(status()).queryByTestId('rich-text-editor-character-count-text')).toBeNull();
    expect(countText().hasAttribute('aria-live')).toBe(false);
  });

  it('enforces the limit on typing and keeps the document within it', async () => {
    render(<CountHarness parts={parts} limit={5} />);
    const editable = await textbox();
    await type(editable, 'abc');
    expect(countText().textContent).toBe('3 / 5 characters');
    await type(editable, 'defgh');
    // Keys past the limit are refused one by one.
    expect(editable.textContent).toContain('abcde');
    expect(countText().textContent).toBe('5 / 5 characters');
    await type(editable, 'f');
    expect(editable.textContent).toContain('abcde');
  });

  it('cuts pasted text at the limit', async () => {
    render(<CountHarness parts={parts} limit={8} />);
    const editable = await textbox();
    await type(editable, 'abcde');
    await paste(editable, 'fghijk');
    expect(countText().textContent).toBe('8 / 8 characters');
    expect(editable.textContent).toContain('abcdefgh');
  });

  it('counts and limits words, and refuses a paste that would cross the limit', async () => {
    render(<CountHarness parts={parts} limit={3} mode="words" />);
    const editable = await textbox();
    await type(editable, 'one two');
    expect(countText().textContent).toBe('2 / 3 words');
    await paste(editable, ' three four five');
    expect(editable.textContent).toContain('one two');
    await type(editable, ' three');
    expect(countText().textContent).toBe('3 / 3 words');
    await type(editable, ' four');
    expect(editable.textContent).toContain('one two three');
  });

  it('refuses a whole paste that would cross the word limit, whatever its last word', async () => {
    render(<CountHarness parts={parts} limit={5} mode="words" />);
    const editable = await textbox();
    await type(editable, 'one two three four');
    await paste(editable, ' five x');
    expect(editable.textContent).toBe('one two three four');
    await paste(editable, ' five xx');
    expect(editable.textContent).toBe('one two three four');
    expect(countText().textContent).toBe('4 / 5 words');
    // A paste that fits is kept whole.
    await paste(editable, ' five');
    expect(editable.textContent).toBe('one two three four five');
  });

  it('cuts a pasted text only between whole characters', async () => {
    render(<CountHarness parts={parts} limit={5} />);
    const editable = await textbox();
    await type(editable, 'abcd');
    // One unit is left and an emoji takes two.
    await paste(editable, '\u{1F600}');
    expect(editable.textContent).toBe('abcd');
    await paste(editable, 'x\u{1F600}');
    expect(editable.textContent).toBe('abcdx');
  });

  it('never splits a joined emoji when it cuts a paste', async () => {
    render(<CountHarness parts={parts} limit={9} />);
    const editable = await textbox();
    await type(editable, 'ab');
    // A family of three is 8 units: 2 + 8 is over 9 by one, and the whole cluster goes.
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
    await paste(editable, family);
    expect(editable.textContent).toBe('ab');
    await paste(editable, `c${family}`);
    expect(editable.textContent).toBe('abc');
  });

  it('keeps a cluster whole when its parts have different marks', async () => {
    render(<CountHarness parts={parts} limit={4} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'ab');
    await act(async () => {
      const { schema } = editor;
      const bold = schema.marks.bold!.create();
      // A bold thumb and its plain skin tone are one character: 2 + 2 + 2 is over 4 by two.
      const line = schema.nodes.paragraph!.create(null, [
        schema.text('\u{1F44D}', [bold]),
        schema.text('\u{1F3FD}'),
      ]);
      editor.view.dispatch(
        editor.state.tr
          .replaceSelection(new Slice(Fragment.from(line), 1, 1))
          .setMeta('paste', true)
      );
    });
    expect(editable.textContent).toBe('ab');
  });

  it('lets an IME composition go over the limit and leaves no preedit letter', async () => {
    render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'ab');
    await act(async () => {
      editable.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    });
    // The preedit letter is replaced by the converted text, which is over the limit by one.
    await act(async () => {
      editor.commands.insertContent('k');
    });
    await act(async () => {
      editor.chain().deleteRange({ from: 3, to: 4 }).insertContent('\u304B\u306A').run();
    });
    await act(async () => {
      editable.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
      await wait(100);
    });
    expect(editable.textContent).toBe('ab\u304B\u306A');
    // The count shows the over state, and nothing is trimmed or left behind.
    expect(countText().textContent).toBe('4 / 3 characters');
    // Typing is refused again, and the text can only be shortened.
    await type(editable, 'x');
    expect(editable.textContent).toBe('ab\u304B\u306A');
    await backspace(editable, 1);
    expect(editable.textContent).toBe('ab\u304B');
  });

  async function composeOver(editable: HTMLElement, editor: NonNullable<Editor>) {
    await type(editable, 'ab');
    await act(async () => {
      editable.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    });
    await act(async () => {
      editor.commands.insertContent('\u304B\u306A\u306B\u307B');
    });
    await act(async () => {
      editable.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
      await wait(100);
    });
    expect(editable.textContent).toBe('ab\u304B\u306A\u306B\u307B');
  }

  it('can be shortened one key at a time after a composition went over by several', async () => {
    render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await composeOver(editable, editor);
    expect(countText().textContent).toBe('6 / 3 characters');
    await backspace(editable, 1);
    expect(editable.textContent).toBe('ab\u304B\u306A\u306B');
    await backspace(editable, 2);
    expect(editable.textContent).toBe('ab\u304B');
    expect(countText().textContent).toBe('3 / 3 characters');
  });

  it('keeps refusing typing and pasting, and loses nothing, over the limit by several', async () => {
    render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await composeOver(editable, editor);
    await type(editable, 'x');
    expect(editable.textContent).toBe('ab\u304B\u306A\u306B\u307B');
    await paste(editable, 'XYZ');
    expect(editable.textContent).toBe('ab\u304B\u306A\u306B\u307B');
  });

  it('offers an undo that shortens a document over the limit by several', async () => {
    render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await composeOver(editable, editor);
    expect(editor.can().undo()).toBe(true);
    await act(async () => {
      editor.commands.undo();
    });
    // The typing and the composition are one history group, so both are undone.
    expect(editable.textContent).toBe('');
    // Redo would bring the text back over the limit, so it is not offered.
    expect(editor.can().redo()).toBe(false);
  });

  it('cuts a paste that arrives while the view is composing', async () => {
    render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'ab');
    await act(async () => {
      editable.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    });
    await act(async () => {
      editor.view.dispatch(editor.state.tr.insertText('XYZW', 3, 3).setMeta('paste', true));
    });
    expect(editable.textContent).toBe('abX');
  });

  it('admits the last change the view reads after the composition has ended', async () => {
    render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'ab');
    // No composition is running, but the change carries the tag the view puts on it.
    await act(async () => {
      editor.view.dispatch(
        editor.state.tr.insertText('\u304B\u306A', 3, 3).setMeta('composition', 1)
      );
    });
    expect(editable.textContent).toBe('ab\u304B\u306A');
    // Without the tag the same change is refused.
    await act(async () => {
      editor.view.dispatch(editor.state.tr.insertText('x', 6, 6));
    });
    expect(editable.textContent).toBe('ab\u304B\u306A');
  });

  it('drops the pasted part of a cluster that began before the paste', async () => {
    render(<CountHarness parts={parts} limit={2} />);
    const editable = await textbox();
    await type(editable, 'a');
    // Two combining marks fit as units but belong to the a: the whole pasted part goes.
    await paste(editable, '\u0301\u0327');
    expect(editable.textContent).toBe('a');
  });

  it('cuts a pasted block selection by its text, not by positions', async () => {
    render(<CountHarness parts={parts} limit={1} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await act(async () => {
      const { schema } = editor;
      const bold = schema.marks.bold!.create();
      const first = schema.nodes.paragraph!.create(null, schema.text('X', [bold]));
      const second = schema.nodes.paragraph!.create(null, schema.text('Y'));
      editor.view.dispatch(
        editor.state.tr
          .replaceSelection(new Slice(Fragment.from([first, second]), 0, 0))
          .setMeta('paste', true)
      );
    });
    expect(editable.textContent).toBe('X');
    // The paragraph the cut emptied is gone, not left behind.
    expect(editor.state.doc.childCount).toBe(1);
  });

  it('keeps the paragraph a paste started in when the cut empties the pasted ones', async () => {
    render(<CountHarness parts={parts} limit={4} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'xy');
    await act(async () => {
      const { schema } = editor;
      const first = schema.nodes.paragraph!.create(null, schema.text('ab'));
      const second = schema.nodes.paragraph!.create(null, schema.text('cd'));
      editor.view.dispatch(
        editor.state.tr
          .replaceSelection(new Slice(Fragment.from([first, second]), 1, 1))
          .setMeta('paste', true)
      );
    });
    expect(editor.getText()).toBe('xyab');
    expect(editor.state.doc.childCount).toBe(1);
  });

  it('counts without a limit and refuses nothing', async () => {
    render(<CountHarness parts={parts} mode="words" />);
    const editable = await textbox();
    await type(editable, 'solo');
    expect(countText().textContent).toBe('1 word');
    await type(editable, ' two three four five six');
    expect(countText().textContent).toBe('6 words');
    expect(status().textContent).toBe('');
  });

  it('only announces at 90% and at the limit, once each, after a pause', async () => {
    render(<CountHarness parts={parts} limit={10} />);
    const editable = await textbox();
    const seen: string[] = [];
    new MutationObserver(() => seen.push(status().textContent ?? '')).observe(status(), {
      childList: true,
      characterData: true,
      subtree: true,
    });
    await type(editable, 'abcdefgh');
    await act(async () => wait(700));
    expect(seen).toEqual([]);
    await type(editable, 'i');
    await waitFor(() => expect(status().textContent).toBe('1 character remaining'), {
      timeout: 2000,
    });
    await type(editable, 'j');
    await waitFor(() => expect(status().textContent).toBe('Limit of 10 characters reached'), {
      timeout: 2000,
    });
    await type(editable, 'k');
    await act(async () => wait(700));
    expect(seen).toEqual(['1 character remaining', 'Limit of 10 characters reached']);
    // Back under 90%: the region is emptied, which a screen reader does not read.
    await backspace(editable, 5);
    await waitFor(() => expect(status().textContent).toBe(''), { timeout: 2000 });
  });

  it('does not announce what is over a threshold at start and never trims it', async () => {
    // HTML input on purpose: a document that is over the limit when it is loaded
    render(<CountHarness parts={parts} limit={5} defaultValue="<p>far over the limit</p>" />);
    const editable = await textbox();
    await waitFor(() => expect(countText().textContent).toBe('18 / 5 characters'));
    await act(async () => wait(700));
    expect(status().textContent).toBe('');
    expect(editable.textContent).toContain('far over the limit');
    // It can only shrink.
    await type(editable, 'x');
    expect(editable.textContent).toContain('far over the limit');
  });

  it('takes every string from the labels', async () => {
    render(
      <CountHarness
        parts={parts}
        limit={4}
        labels={{
          count: ({ count, limit }) => `${count} sur ${limit}`,
          countNearLimit: () => 'presque',
          countAtLimit: () => 'complet',
        }}
      />
    );
    const editable = await textbox();
    await waitFor(() => expect(countText().textContent).toBe('0 sur 4'));
    await type(editable, 'abcd');
    await waitFor(() => expect(status().textContent).toBe('complet'), { timeout: 2000 });
  });

  it('gives children the count state', async () => {
    render(
      <CountHarness parts={parts} limit={10}>
        {({ count, remaining, level }) => `${count}/${remaining}/${level}`}
      </CountHarness>
    );
    const editable = await textbox();
    await waitFor(() => expect(countText().textContent).toBe('0/10/none'));
    await type(editable, 'abcdefghi');
    expect(countText().textContent).toBe('9/1/near');
  });

  it('keeps the limit of each editor to itself', async () => {
    const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorCharacterCount } = parts;
    render(
      <>
        <RichTextEditorRoot>
          <RichTextEditorContent aria-label="One" />
          <Probe name="One" />
          <RichTextEditorCharacterCount limit={3} />
        </RichTextEditorRoot>
        <RichTextEditorRoot>
          <RichTextEditorContent aria-label="Two" />
          <Probe name="Two" />
          <RichTextEditorCharacterCount limit={20} />
        </RichTextEditorRoot>
      </>
    );
    const one = await textbox('One');
    const two = await textbox('Two');
    await type(one, 'abcdef');
    await type(two, 'abcdef');
    expect(one.textContent).toContain('abc');
    expect(one.textContent).not.toContain('abcd');
    expect(two.textContent).toContain('abcdef');
  });

  it('follows a changed limit', async () => {
    const view = render(<CountHarness parts={parts} limit={3} />);
    const editable = await textbox();
    await type(editable, 'abcd');
    expect(editable.textContent).not.toContain('abcd');
    view.rerender(<CountHarness parts={parts} limit={6} />);
    await waitFor(() => expect(countText().textContent).toBe('3 / 6 characters'));
    await type(editable, 'def');
    expect(editable.textContent).toContain('abcdef');
  });

  it('does not offer undo or redo that a lowered limit would refuse', async () => {
    const view = render(<CountHarness parts={parts} limit={5} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'abcde');
    await act(async () => wait(600));
    view.rerender(<CountHarness parts={parts} limit={4} />);
    await waitFor(() => expect(countText().textContent).toBe('5 / 4 characters'));
    await backspace(editable, 1);
    expect(editable.textContent).toBe('abcd');
    // Undo would bring the fifth character back over the limit.
    expect(editor.can().undo()).toBe(false);
    let done = true;
    await act(async () => {
      done = editor.commands.undo();
    });
    expect(done).toBe(false);
    expect(editable.textContent).toBe('abcd');
    // The shortcut is handled, so the browser does not run its own undo on top.
    expect(fireEvent.keyDown(editable, { key: 'z', ctrlKey: true })).toBe(false);
    expect(editable.textContent).toBe('abcd');
    // Within the limit, history still works.
    await type(editable, 'x');
    await act(async () => wait(600));
    await type(editable, 'y');
    expect(editable.textContent).toBe('abcd');
  });

  it('does not offer a redo that a lowered limit would refuse', async () => {
    const view = render(<CountHarness parts={parts} limit={5} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'abcd');
    await act(async () => wait(600));
    await type(editable, 'e');
    expect(editor.can().undo()).toBe(true);
    await act(async () => {
      editor.commands.undo();
    });
    expect(editable.textContent).toBe('abcd');
    expect(editor.can().redo()).toBe(true);
    view.rerender(<CountHarness parts={parts} limit={4} />);
    await waitFor(() => expect(countText().textContent).toBe('4 / 4 characters'));
    expect(editor.can().redo()).toBe(false);
    await act(async () => {
      editor.commands.redo();
    });
    expect(editable.textContent).toBe('abcd');
  });

  it('keeps undo and redo while they stay within the limit', async () => {
    render(<CountHarness parts={parts} limit={5} />);
    const editable = await textbox();
    const editor = editorOf(editable);
    await type(editable, 'abc');
    await act(async () => wait(600));
    await type(editable, 'de');
    await act(async () => {
      editor.commands.undo();
    });
    expect(editable.textContent).toBe('abc');
    await act(async () => {
      editor.commands.redo();
    });
    expect(editable.textContent).toBe('abcde');
  });

  it('renders nothing and warns when the feature is not in a restricted list', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<CountHarness parts={parts} limit={3} features={['bold']} />);
    const editable = await textbox();
    expect(screen.queryByTestId('rich-text-editor-character-count')).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"characterCount" feature'));
    // Without the part's limit, nothing is enforced.
    await type(editable, 'abcdef');
    expect(editable.textContent).toContain('abcdef');
  });
});

function BubbleHarness({
  parts,
  menuLabel,
  ...props
}: RootProps & { parts: Parts; menuLabel?: string }) {
  const {
    RichTextEditorRoot,
    RichTextEditorContent,
    RichTextEditorBubbleMenu,
    RichTextEditorBold,
    RichTextEditorItalic,
    RichTextEditorLink,
  } = parts;
  return (
    <RichTextEditorRoot defaultValue="<p>alpha beta gamma</p>" {...props}>
      <RichTextEditorContent aria-label="Notes" />
      <Probe name="Notes" />
      <RichTextEditorBubbleMenu aria-label={menuLabel}>
        <RichTextEditorBold />
        <RichTextEditorItalic />
        <RichTextEditorLink />
      </RichTextEditorBubbleMenu>
    </RichTextEditorRoot>
  );
}

describe.each(bases)('%s bubble menu', (_name, parts) => {
  it('is absent without a selection and shows over one, with a name and the shortcut', async () => {
    render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    expect(screen.queryByRole('toolbar')).toBeNull();
    await select(editable, 0, 5);
    const menu = await screen.findByRole('toolbar', { name: 'Selection formatting' });
    expect(menu.getAttribute('data-slot')).toBe('rich-text-editor-bubble-menu');
    expect(menu.getAttribute('aria-keyshortcuts')).toBe('Alt+F10');
    // It never took focus, and it belongs to the widget.
    expect(editable).toHaveFocus();
    expect(
      within(screen.getByTestId('rich-text-editor')).getByRole('toolbar', {
        name: 'Selection formatting',
      })
    ).toBe(menu);
    expect(screen.getByRole('button', { name: 'Bold' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Link' })).toBeTruthy();
    await select(editable, 2, 2);
    await waitFor(() => expect(screen.queryByRole('toolbar')).toBeNull());
  });

  it('takes its name from aria-label first and the labels second', async () => {
    const view = render(<BubbleHarness parts={parts} menuLabel="Quick format" />);
    const editable = await textbox();
    await select(editable, 0, 5);
    expect(await screen.findByRole('toolbar', { name: 'Quick format' })).toBeTruthy();
    view.unmount();
    render(<BubbleHarness parts={parts} labels={{ bubbleMenu: 'Formato' }} />);
    await select(await textbox(), 0, 5);
    expect(await screen.findByRole('toolbar', { name: 'Formato' })).toBeTruthy();
  });

  it('moves focus into the menu with Alt+F10 only while it has a selection', async () => {
    render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    editable.focus();
    // Nothing selected: the key is left alone and focus stays.
    expect(fireEvent.keyDown(editable, { key: 'F10', altKey: true })).toBe(true);
    expect(editable).toHaveFocus();
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    expect(fireEvent.keyDown(editable, { key: 'F10', altKey: true })).toBe(false);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bold' })).toHaveFocus());
  });

  it('shows the menu at once for Alt+F10 pressed right after selecting', async () => {
    render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    await select(editable, 0, 5, 0);
    fireEvent.keyDown(editable, { key: 'F10', altKey: true });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bold' })).toHaveFocus());
  });

  it('returns focus to the text on Escape', async () => {
    render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    fireEvent.keyDown(editable, { key: 'F10', altKey: true });
    const bold = screen.getByRole('button', { name: 'Bold' });
    await waitFor(() => expect(bold).toHaveFocus());
    fireEvent.keyDown(bold, { key: 'Escape' });
    await waitFor(() => expect(editable).toHaveFocus());
  });

  it('runs an action on the selection and stays shown', async () => {
    render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    await waitFor(() => expect(within(editable).getByText('alpha').tagName).toBe('STRONG'));
    expect(screen.getByRole('toolbar', { name: 'Selection formatting' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('goes away when the editor is locked', async () => {
    const view = render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    view.rerender(<BubbleHarness parts={parts} readOnly />);
    await waitFor(() => expect(screen.queryByRole('toolbar')).toBeNull());
  });

  it('keeps the frame out of the tab order after a new value or a reset', async () => {
    const frame = () => screen.getByTestId('rich-text-editor-bubble-menu-frame');
    function Controlled({ value }: { value: string }) {
      return <BubbleHarness parts={parts} value={value} onValueChange={() => {}} />;
    }
    const view = render(<Controlled value="<p>alpha beta gamma</p>" />);
    let editable = await textbox();
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    const element = frame();
    expect(element.tabIndex).toBe(-1);
    view.rerender(<Controlled value="<p>delta epsilon zeta</p>" />);
    await waitFor(() => expect(editable.textContent).toBe('delta epsilon zeta'));
    expect(element.tabIndex).toBe(-1);
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    expect(frame().tabIndex).toBe(-1);
    view.unmount();

    // A reset replaces the document too.
    function Resettable() {
      return (
        <parts.RichTextEditorRoot defaultValue="<p>alpha beta gamma</p>">
          <parts.RichTextEditorContent aria-label="Form" />
          <Probe name="Form" />
          <parts.RichTextEditorBubbleMenu>
            <parts.RichTextEditorBold />
          </parts.RichTextEditorBubbleMenu>
        </parts.RichTextEditorRoot>
      );
    }
    render(<Resettable />);
    editable = await textbox('Form');
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    const kept = frame();
    await act(async () => resets.get('Form')!());
    expect(kept.tabIndex).toBe(-1);
  });

  it('describes the shortcut from the textbox while a menu is configured', async () => {
    const view = render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    await waitFor(() => expect(editable.getAttribute('aria-keyshortcuts')).toBe('Alt+F10'));
    const hint = screen.getByTestId('rich-text-editor-bubble-hint');
    expect(editable.getAttribute('aria-describedby')).toBe(hint.id);
    expect(hint.textContent).toBe(
      'With text selected, Alt+F10 moves focus to the formatting menu.'
    );
    view.unmount();
    const utils = render(
      <parts.RichTextEditorRoot labels={{ bubbleMenuHint: 'Alt+F10 abre el menu.' }}>
        <parts.RichTextEditorContent aria-label="Notes" aria-describedby="help" />
        <p id="help">Help</p>
        <parts.RichTextEditorBubbleMenu>
          <parts.RichTextEditorBold />
        </parts.RichTextEditorBubbleMenu>
      </parts.RichTextEditorRoot>
    );
    const field = await textbox();
    await waitFor(() => expect(field.getAttribute('aria-keyshortcuts')).toBe('Alt+F10'));
    const customHint = screen.getByTestId('rich-text-editor-bubble-hint');
    expect(customHint.textContent).toBe('Alt+F10 abre el menu.');
    expect(field.getAttribute('aria-describedby')).toBe(`help ${customHint.id}`);
    utils.unmount();
    // Without a menu there is no shortcut to announce.
    render(
      <parts.RichTextEditorRoot>
        <parts.RichTextEditorContent aria-label="Notes" />
      </parts.RichTextEditorRoot>
    );
    const bare = await textbox();
    expect(bare.hasAttribute('aria-keyshortcuts')).toBe(false);
    expect(bare.hasAttribute('aria-describedby')).toBe(false);
  });

  it('does not claim Alt+F10 when no button in the menu can take focus', async () => {
    render(
      <parts.RichTextEditorRoot defaultValue="<p>alpha beta gamma</p>">
        <parts.RichTextEditorContent aria-label="Notes" />
        <parts.RichTextEditorBubbleMenu>
          <parts.RichTextEditorUndo />
        </parts.RichTextEditorBubbleMenu>
      </parts.RichTextEditorRoot>
    );
    const editable = await textbox();
    await select(editable, 0, 5);
    await screen.findByRole('toolbar', { name: 'Selection formatting' });
    expect(fireEvent.keyDown(editable, { key: 'F10', altKey: true })).toBe(true);
    expect(editable).toHaveFocus();
  });

  it('gives up quietly when a menu pressed right after selecting has no button to focus', async () => {
    render(
      <parts.RichTextEditorRoot defaultValue="<p>alpha beta gamma</p>">
        <parts.RichTextEditorContent aria-label="Notes" />
        <parts.RichTextEditorBubbleMenu>
          <parts.RichTextEditorUndo />
        </parts.RichTextEditorBubbleMenu>
      </parts.RichTextEditorRoot>
    );
    const editable = await textbox();
    await select(editable, 0, 5, 0);
    fireEvent.keyDown(editable, { key: 'F10', altKey: true });
    await act(async () => wait(300));
    expect(editable).toHaveFocus();
  });

  it('drops a pending Alt+F10 when the selection goes away', async () => {
    render(<BubbleHarness parts={parts} />);
    const editable = await textbox();
    await select(editable, 0, 5, 0);
    fireEvent.keyDown(editable, { key: 'F10', altKey: true });
    // Collapsing the selection before the parts have mounted cancels the request: focus stays
    // in the text however long the menu takes.
    await act(async () => {
      editorOf(editable).commands.setTextSelection(2);
    });
    await act(async () => wait(300));
    await waitFor(() => expect(screen.queryByRole('toolbar')).toBeNull());
    expect(editable).toHaveFocus();
  });

  it('shows one menu per editor', async () => {
    const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorBubbleMenu } = parts;
    const { RichTextEditorBold } = parts;
    render(
      <>
        <RichTextEditorRoot defaultValue="<p>alpha beta</p>">
          <RichTextEditorContent aria-label="One" />
          <RichTextEditorBubbleMenu aria-label="Menu one">
            <RichTextEditorBold />
          </RichTextEditorBubbleMenu>
        </RichTextEditorRoot>
        <RichTextEditorRoot defaultValue="<p>gamma delta</p>">
          <RichTextEditorContent aria-label="Two" />
          <RichTextEditorBubbleMenu aria-label="Menu two">
            <RichTextEditorBold />
          </RichTextEditorBubbleMenu>
        </RichTextEditorRoot>
      </>
    );
    await select(await textbox('One'), 0, 5);
    await screen.findByRole('toolbar', { name: 'Menu one' });
    expect(screen.queryByRole('toolbar', { name: 'Menu two' })).toBeNull();
  });

  it('renders nothing on the server, so no style attribute either', async () => {
    const { renderToString } = await import('react-dom/server');
    const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorBubbleMenu } = parts;
    const view = renderToString(
      <RichTextEditorRoot>
        <RichTextEditorContent aria-label="Notes" />
        <RichTextEditorBubbleMenu>
          <parts.RichTextEditorBold />
        </RichTextEditorBubbleMenu>
      </RichTextEditorRoot>
    );
    expect(view).not.toContain('bubble-menu');
    expect(view).not.toContain('style=');
  });
});
