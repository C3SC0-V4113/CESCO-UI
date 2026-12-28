// HTML input on purpose: jsdom has no real typing, so these tests seed the document with
// defaultValue or value to check the schema filter, the HTML value and form reset. Typing is covered by the e2e specs.
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import * as AriaEditor from '@/registry/bases/aria/rich-text-editor/rich-text-editor';
import * as BaseEditor from '@/registry/bases/base/rich-text-editor/rich-text-editor';
import * as RadixEditor from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

configure({ testIdAttribute: 'data-slot' });

type Parts = typeof BaseEditor;
const bases: [string, Parts][] = [
  ['base', BaseEditor],
  ['radix', RadixEditor as unknown as Parts],
  ['aria', AriaEditor as unknown as Parts],
];
type RootProps = Omit<Parameters<Parts['RichTextEditorRoot']>[0], 'children'>;

const ALL = ['bold', 'bulletList', 'orderedList', 'blockquote', 'heading', 'link'] as const;

function Harness({
  parts,
  name,
  children,
  ...props
}: RootProps & { parts: Parts; name?: string; children?: ReactNode }) {
  const {
    RichTextEditorRoot,
    RichTextEditorToolbar,
    RichTextEditorBold,
    RichTextEditorHeading,
    RichTextEditorBulletList,
    RichTextEditorOrderedList,
    RichTextEditorBlockquote,
    RichTextEditorLink,
    RichTextEditorContent,
    RichTextEditorInput,
  } = parts;
  return (
    <RichTextEditorRoot features={ALL} {...props}>
      <RichTextEditorToolbar>
        <RichTextEditorBold />
        <RichTextEditorHeading level={1} />
        <RichTextEditorHeading level={2} />
        <RichTextEditorHeading level={3} />
        <RichTextEditorBulletList />
        <RichTextEditorOrderedList />
        <RichTextEditorBlockquote />
        <RichTextEditorLink />
      </RichTextEditorToolbar>
      <RichTextEditorContent aria-label="Notes" />
      {name && <RichTextEditorInput name={name} />}
      {children}
    </RichTextEditorRoot>
  );
}

function button(name: string) {
  return screen.getByRole<HTMLButtonElement>('button', { name });
}

async function textbox() {
  return screen.findByRole('textbox', { name: 'Notes' });
}

function mirror() {
  return screen.getByTestId<HTMLInputElement>('rich-text-editor-input');
}

/** Puts the caret inside the text of the first link, the way a click in the text would. */
async function caretInLink(editable: HTMLElement) {
  const walker = document.createTreeWalker(editable, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node && !/^(old|abc)$/.test(node.textContent ?? '')) node = walker.nextNode();
  await act(async () => {
    editable.focus();
    const range = document.createRange();
    range.setStart(node!, 1);
    range.collapse(true);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

/** The links of an HTML string with their attributes, whatever their order. */
function linksOf(html: string) {
  return [...html.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)].map(([, attributes, text]) => ({
    href: /\bhref="([^"]*)"/.exec(attributes!)?.[1] ?? null,
    rel: /\brel="([^"]*)"/.exec(attributes!)?.[1] ?? null,
    target: /\btarget="([^"]*)"/.exec(attributes!)?.[1] ?? null,
    text,
  }));
}

async function openLink() {
  fireEvent.click(button('Link'));
  return screen.findByRole('textbox', { name: 'Link URL' });
}

// jsdom has no layout. ProseMirror measures a range when a command scrolls the selection into view.
beforeAll(() => {
  const empty = { length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] };
  Range.prototype.getClientRects = () => empty as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(bases)('rich text editor blocks and link (%s)', (_name, parts) => {
  it('renders pressed buttons for the blocks and each heading level', async () => {
    render(<Harness parts={parts} defaultValue="<p>abc</p>" />);
    await textbox();
    const toolbar = screen.getByRole('toolbar', { name: 'Text formatting' });
    for (const name of [
      'Heading 1',
      'Heading 2',
      'Heading 3',
      'Bulleted list',
      'Numbered list',
      'Quote',
    ]) {
      const control = within(toolbar).getByRole('button', { name });
      expect(control.getAttribute('aria-pressed')).toBe('false');
    }
    expect(screen.getAllByTestId('rich-text-editor-block-button')).toHaveLength(3);
    expect(screen.getAllByTestId('rich-text-editor-heading')).toHaveLength(3);
    // The link button opens a dialog, so it announces that and carries no pressed state.
    const link = button('Link');
    expect(link.hasAttribute('aria-pressed')).toBe(false);
    expect(link.getAttribute('data-slot')).toBe('rich-text-editor-link');
    await waitFor(() =>
      expect(button('Bulleted list').getAttribute('aria-keyshortcuts')).toMatch(
        /^(Control|Meta)\+Shift\+8$/
      )
    );
    expect(button('Heading 2').getAttribute('aria-keyshortcuts')).toMatch(
      /^(Control|Meta)\+Alt\+2$/
    );
    expect(link.getAttribute('aria-keyshortcuts')).toMatch(/^(Control|Meta)\+K$/);
  });

  it('toggles lists, quote and headings and reports the pressed state', async () => {
    render(<Harness parts={parts} name="notes" defaultValue="<p>abc</p>" />);
    const editable = await textbox();
    await waitFor(() => expect(mirror().value).toBe('<p>abc</p>'));

    fireEvent.click(button('Bulleted list'));
    await waitFor(() => expect(mirror().value).toBe('<ul><li><p>abc</p></li></ul>'));
    expect(button('Bulleted list').getAttribute('aria-pressed')).toBe('true');
    expect(within(within(editable).getByRole('list')).getByRole('listitem').textContent).toBe(
      'abc'
    );

    // Turning it off restores the paragraph.
    fireEvent.click(button('Bulleted list'));
    await waitFor(() => expect(mirror().value).toBe('<p>abc</p>'));
    expect(button('Bulleted list').getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(button('Numbered list'));
    await waitFor(() => expect(mirror().value).toBe('<ol><li><p>abc</p></li></ol>'));
    expect(button('Numbered list').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button('Numbered list'));

    fireEvent.click(button('Quote'));
    await waitFor(() => expect(mirror().value).toBe('<blockquote><p>abc</p></blockquote>'));
    expect(button('Quote').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button('Quote'));
    await waitFor(() => expect(mirror().value).toBe('<p>abc</p>'));

    fireEvent.click(button('Heading 2'));
    await waitFor(() => expect(mirror().value).toBe('<h2>abc</h2>'));
    expect(button('Heading 2').getAttribute('aria-pressed')).toBe('true');
    expect(button('Heading 1').getAttribute('aria-pressed')).toBe('false');
    // Another level replaces it, and the same level again turns it back into a paragraph.
    fireEvent.click(button('Heading 3'));
    await waitFor(() => expect(mirror().value).toBe('<h3>abc</h3>'));
    expect(button('Heading 2').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button('Heading 3'));
    await waitFor(() => expect(mirror().value).toBe('<p>abc</p>'));
  });

  it('renders nothing for a block or link whose feature is missing and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Harness parts={parts} features={['bold']} />);
    await textbox();
    for (const name of ['Bulleted list', 'Numbered list', 'Quote', 'Heading 1', 'Link']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"bulletList" feature'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"orderedList" feature'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"blockquote" feature'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"heading" feature'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"link" feature'));
  });

  it('uses the labels of the root for every new string', async () => {
    render(
      <Harness
        parts={parts}
        labels={{
          bulletList: 'Lista',
          orderedList: 'Lista numerada',
          blockquote: 'Cita',
          heading1: 'Título 1',
          heading2: 'Título 2',
          heading3: 'Título 3',
          link: 'Enlace',
          linkUrl: 'Dirección',
          linkApply: 'Aplicar',
          linkRemove: 'Quitar enlace',
          linkInvalid: 'Dirección no válida',
        }}
        defaultValue='<p><a href="https://example.com">abc</a></p>'
      />
    );
    const editable = await textbox();
    for (const name of [
      'Lista',
      'Lista numerada',
      'Cita',
      'Título 1',
      'Título 2',
      'Título 3',
      'Enlace',
    ]) {
      expect(button(name)).toBeTruthy();
    }
    await caretInLink(editable);
    fireEvent.click(button('Enlace'));
    const field = await screen.findByRole('textbox', { name: 'Dirección' });
    expect(screen.getByRole('dialog', { name: 'Enlace' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aplicar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Quitar enlace' })).toBeTruthy();
    fireEvent.change(field, { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Dirección no válida');
  });

  it('keeps blocks, headings and safe links, and flattens what the schema does not allow', async () => {
    render(
      <Harness
        parts={parts}
        name="notes"
        defaultValue={
          '<h1>One</h1><h4>Four</h4><ul><li><p>a</p><ul><li><p>nested</p></li></ul></li></ul><blockquote><p>q</p></blockquote>' +
          '<p><a href="https://example.com" target="_blank" onclick="x()">safe</a> ' +
          '<a href="javascript:alert(1)">js</a> <a href="data:text/html,x">data</a> ' +
          '<a href="/relative">rel</a> <a href="mailto:me@example.com">mail</a></p>'
        }
      />
    );
    await textbox();
    await waitFor(() => expect(mirror().value).toContain('<h1>One</h1>'));
    const html = mirror().value;
    // A level outside 1 to 3 is not a heading.
    expect(html).not.toContain('<h4');
    expect(html).toContain('Four');
    // A list item holds one paragraph, so Tab never has a nested list to indent into.
    expect(html).not.toMatch(/<li>(?:(?!<\/li>).)*<ul>/);
    expect(html).toContain('<blockquote><p>q</p></blockquote>');
    // Safe addresses are kept with a rel and no target; the rest become plain text.
    expect(linksOf(html)).toEqual([
      {
        href: 'https://example.com',
        rel: 'noopener noreferrer nofollow',
        target: null,
        text: 'safe',
      },
      {
        href: 'mailto:me@example.com',
        rel: 'noopener noreferrer nofollow',
        target: null,
        text: 'mail',
      },
    ]);
    expect(html).not.toMatch(/javascript:|data:text|href="\/relative"|target=|onclick/);
    for (const text of ['js', 'data', 'rel']) expect(html).toContain(text);
  });

  it('supports every format without a features list and does not warn', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Harness
        parts={parts}
        name="notes"
        features={undefined}
        defaultValue='<h2>T</h2><ul><li>a</li></ul><ol><li>b</li></ol><blockquote><p>q</p></blockquote><p><strong>s</strong> <a href="https://example.com">l</a></p>'
      />
    );
    await textbox();
    for (const name of ['Bulleted list', 'Numbered list', 'Quote', 'Heading 1', 'Link']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    await waitFor(() => expect(mirror().value).toContain('<h2>T</h2>'));
    for (const tag of ['<ul>', '<ol>', '<blockquote>', '<strong>', 'href="https://example.com"']) {
      expect(mirror().value).toContain(tag);
    }
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('feature'));
  });

  it('reports a blur when focus moves into another editor popover', async () => {
    const onBlur = vi.fn();
    render(
      <>
        <Harness parts={parts} defaultValue="<p>first</p>" onBlur={onBlur} />
        <Harness parts={parts} defaultValue="<p>second</p>" />
      </>
    );
    await waitFor(() => expect(screen.getAllByRole('textbox', { name: 'Notes' })).toHaveLength(2));
    const [first, second] = screen.getAllByRole('textbox', { name: 'Notes' });
    act(() => first.focus());
    // The second editor opens its popover and moves focus into its portaled field.
    fireEvent.keyDown(second, { key: 'k', ctrlKey: true, metaKey: true });
    const field = await screen.findByRole('textbox', { name: 'Link URL' });
    await waitFor(() => expect(field).toHaveFocus());
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('keeps its own popover part of the widget', async () => {
    const onBlur = vi.fn();
    render(<Harness parts={parts} defaultValue="<p>abc</p>" onBlur={onBlur} />);
    const editable = await textbox();
    act(() => editable.focus());
    fireEvent.keyDown(editable, { key: 'k', ctrlKey: true, metaKey: true });
    const field = await screen.findByRole('textbox', { name: 'Link URL' });
    await waitFor(() => expect(field).toHaveFocus());
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('shows a disabled link as readable text and keeps its address in the value', async () => {
    const html = '<p><a href="https://example.com">kept</a></p>';
    const { rerender } = render(
      <Harness parts={parts} name="notes" disabled defaultValue={html} />
    );
    const editable = await textbox();
    await waitFor(() => expect(mirror().value).toContain('href="https://example.com"'));
    // Still in the accessibility tree with its label, disabled state and text, but nothing to
    // focus or follow.
    expect(editable.getAttribute('aria-disabled')).toBe('true');
    expect(editable.textContent).toContain('kept');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'kept' })).toBeNull());
    rerender(<Harness parts={parts} name="notes" defaultValue={html} />);
    expect(await screen.findByRole('link', { name: 'kept' })).toBeTruthy();
    expect(mirror().value).toContain('href="https://example.com"');
  });

  it.each([['disabled'], ['readOnly']])(
    'closes an open link dialog when the editor becomes %s and keeps focus in the widget',
    async (state) => {
      const onBlur = vi.fn();
      const { rerender } = render(
        <Harness parts={parts} defaultValue="<p>abc</p>" onBlur={onBlur} />
      );
      const editable = await textbox();
      act(() => editable.focus());
      const field = await openLink();
      await waitFor(() => expect(field).toHaveFocus());
      rerender(
        <Harness parts={parts} defaultValue="<p>abc</p>" onBlur={onBlur} {...{ [state]: true }} />
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // The text takes focus back, a disabled one through a temporary tab stop.
      await waitFor(() => expect(editable).toHaveFocus());
      expect(onBlur).not.toHaveBeenCalled();
    }
  );

  it('gives a disabled and read-only editor no tab stop', async () => {
    render(<Harness parts={parts} disabled readOnly defaultValue="<p>abc</p>" />);
    const editable = await textbox();
    expect(editable.hasAttribute('tabindex')).toBe(false);
    expect(editable.getAttribute('aria-disabled')).toBe('true');
  });

  it('does not change the value when an unchanged address is applied', async () => {
    const onValueChange = vi.fn();
    render(
      <Harness
        parts={parts}
        onValueChange={onValueChange}
        defaultValue='<p><a href="https://example.test">old</a> tail</p>'
      />
    );
    const editable = await textbox();
    await caretInLink(editable);
    const field = await openLink();
    expect((field as HTMLInputElement).value).toBe('https://example.test');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('drops blocks and links from loaded HTML when their features are off', async () => {
    render(
      <Harness
        parts={parts}
        name="notes"
        features={['bold']}
        defaultValue='<h2>T</h2><ul><li>a</li></ul><blockquote>q</blockquote><p><a href="https://example.com">l</a></p>'
      />
    );
    await textbox();
    await waitFor(() => expect(mirror().value).toContain('T'));
    expect(mirror().value).not.toMatch(/<(h2|ul|li|blockquote|a)\b/);
  });

  describe('link popover', () => {
    it('opens a named dialog with a labelled address field focused', async () => {
      render(<Harness parts={parts} defaultValue="<p>abc</p>" />);
      await textbox();
      const field = await openLink();
      expect(screen.getByRole('dialog', { name: 'Link' })).toBeTruthy();
      expect(field.getAttribute('aria-invalid')).toBeNull();
      await waitFor(() => expect(field).toHaveFocus());
      expect(screen.getByRole('button', { name: 'Apply' })).toBeTruthy();
      // Nothing to remove outside a link.
      expect(screen.queryByRole('button', { name: 'Remove link' })).toBeNull();
    });

    it.each([
      'javascript:alert(1)',
      ' JaVaScRiPt:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:x',
      '//evil.example',
      '',
    ])('refuses %j, reports the error and changes nothing', async (typed) => {
      render(<Harness parts={parts} name="notes" defaultValue="<p>abc</p>" />);
      await textbox();
      const field = await openLink();
      fireEvent.change(field, { target: { value: typed } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      const alert = await screen.findByRole('alert');
      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(field.getAttribute('aria-describedby')).toBe(alert.id);
      expect(screen.getByRole('dialog', { name: 'Link' })).toBeTruthy();
      expect(mirror().value).toBe('<p>abc</p>');
      // Typing again clears the error.
      fireEvent.change(field, { target: { value: 'x' } });
      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    });

    it('applies with Enter, inserting the address as the text when nothing is selected', async () => {
      render(<Harness parts={parts} name="notes" defaultValue="<p>abc</p>" />);
      await textbox();
      const field = await openLink();
      fireEvent.change(field, { target: { value: 'example.com/docs' } });
      fireEvent.keyDown(field, { key: 'Enter' });
      await waitFor(() =>
        expect(linksOf(mirror().value)[0]).toEqual({
          href: 'https://example.com/docs',
          rel: 'noopener noreferrer nofollow',
          text: 'https://example.com/docs',
          target: null,
        })
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('edits and removes the link under the cursor', async () => {
      render(
        <Harness
          parts={parts}
          name="notes"
          defaultValue='<p><a href="https://old.example">old</a> tail</p>'
        />
      );
      const editable = await textbox();
      await caretInLink(editable);
      const field = await openLink();
      expect((field as HTMLInputElement).value).toBe('https://old.example');
      fireEvent.change(field, { target: { value: 'mailto:me@example.com' } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      await waitFor(() =>
        expect(linksOf(mirror().value)[0]).toEqual({
          href: 'mailto:me@example.com',
          rel: 'noopener noreferrer nofollow',
          text: 'old',
          target: null,
        })
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      await caretInLink(editable);
      await openLink();
      fireEvent.click(screen.getByRole('button', { name: 'Remove link' }));
      await waitFor(() => expect(mirror().value).toBe('<p>old tail</p>'));
    });

    it('marks the field invalid in a way the vendored Field styles', async () => {
      render(<Harness parts={parts} defaultValue="<p>abc</p>" />);
      await textbox();
      const field = await openLink();
      expect(screen.getByTestId('field').hasAttribute('data-invalid')).toBe(false);
      fireEvent.change(field, { target: { value: 'javascript:alert(1)' } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      await screen.findByRole('alert');
      // The vendored Field matches data-[invalid=true], not an empty attribute.
      expect(screen.getByTestId('field').getAttribute('data-invalid')).toBe('true');
    });

    it('leaves focus alone when an outside press closes it', async () => {
      render(
        <>
          <button type="button">Elsewhere</button>
          <Harness parts={parts} defaultValue="<p>abc</p>" />
        </>
      );
      const editable = await textbox();
      await openLink();
      const elsewhere = screen.getByRole('button', { name: 'Elsewhere', hidden: true });
      act(() => elsewhere.focus());
      fireEvent.pointerDown(elsewhere);
      fireEvent.mouseDown(elsewhere);
      fireEvent.click(elsewhere);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // Neither the popover nor the editor takes focus back from the control that was pressed.
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(editable).not.toHaveFocus();
    });

    it('closes with Escape and gives the text focus', async () => {
      render(<Harness parts={parts} defaultValue="<p>abc</p>" />);
      const editable = await textbox();
      const field = await openLink();
      fireEvent.keyDown(field, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(editable).toHaveFocus());
    });
  });

  describe('Mod+K', () => {
    it('opens the popover and keeps the browser shortcut away', async () => {
      render(<Harness parts={parts} defaultValue="<p>abc</p>" />);
      const editable = await textbox();
      const notPrevented = fireEvent.keyDown(editable, { key: 'k', ctrlKey: true, metaKey: true });
      expect(notPrevented).toBe(false);
      expect(await screen.findByRole('dialog', { name: 'Link' })).toBeTruthy();
    });
  });
});
