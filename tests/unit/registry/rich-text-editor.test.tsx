// HTML input on purpose: jsdom has no real typing, so these tests seed the document with
// defaultValue or value to check the schema filter, the HTML value and form reset. Typing is covered by the e2e specs.
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { renderToString as toHtml } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

function Probe({ parts }: { parts: Parts }) {
  const state = parts.useRichTextEditor();
  const [ranBold, setRanBold] = useState<boolean | null>(null);
  return (
    <>
      <p data-slot="probe">
        {JSON.stringify({
          ready: state.ready,
          value: state.value,
          isEmpty: state.isEmpty,
          canUndo: state.canRun('undo'),
          ranBold,
        })}
      </p>
      <button type="button" onClick={() => setRanBold(state.run('bold'))}>
        Run bold
      </button>
    </>
  );
}

function Harness({
  parts,
  name,
  form,
  hasToolbar = true,
  placeholder,
  contentProps,
  children,
  ...props
}: RootProps & {
  parts: Parts;
  name?: string;
  form?: string;
  hasToolbar?: boolean;
  placeholder?: string;
  contentProps?: Parameters<Parts['RichTextEditorContent']>[0];
  children?: ReactNode;
}) {
  const {
    RichTextEditorRoot,
    RichTextEditorToolbar,
    RichTextEditorToolbarGroup,
    RichTextEditorSeparator,
    RichTextEditorBold,
    RichTextEditorItalic,
    RichTextEditorUnderline,
    RichTextEditorUndo,
    RichTextEditorRedo,
    RichTextEditorContent,
    RichTextEditorInput,
  } = parts;
  return (
    <RichTextEditorRoot features={['bold', 'italic', 'underline', 'history']} {...props}>
      {hasToolbar && (
        <RichTextEditorToolbar>
          <RichTextEditorToolbarGroup aria-label="Marks">
            <RichTextEditorBold />
            <RichTextEditorItalic />
            <RichTextEditorUnderline />
          </RichTextEditorToolbarGroup>
          <RichTextEditorSeparator />
          <RichTextEditorToolbarGroup aria-label="History">
            <RichTextEditorUndo />
            <RichTextEditorRedo />
          </RichTextEditorToolbarGroup>
        </RichTextEditorToolbar>
      )}
      <RichTextEditorContent aria-label="Notes" placeholder={placeholder} {...contentProps} />
      {name && <RichTextEditorInput name={name} form={form} />}
      {children}
    </RichTextEditorRoot>
  );
}

async function editor() {
  return screen.findByRole('textbox');
}

function readProbe() {
  return JSON.parse(screen.getByTestId('probe').textContent ?? '{}') as {
    ready: boolean;
    value: string;
    isEmpty: boolean;
    canUndo: boolean;
    ranBold: boolean | null;
  };
}

function button(name: string) {
  return screen.getByRole<HTMLButtonElement>('button', { name });
}

function mirror() {
  return screen.queryByTestId<HTMLInputElement>('rich-text-editor-input');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(bases)('rich text editor (%s)', (_name, parts) => {
  it('shows a labelled pending shell, then the textbox', async () => {
    // The server render has no editor, no editable area and none of the initial HTML.
    const markup = toHtml(<Harness parts={parts} defaultValue="<p>secret</p>" />);
    expect(markup).toContain('Loading editor…');
    expect(markup).not.toContain('contenteditable');
    expect(markup).not.toContain('secret');
    render(<Harness parts={parts} />);
    const textbox = await editor();
    expect(screen.queryByText('Loading editor…')).toBeNull();
    expect(textbox.getAttribute('aria-multiline')).toBe('true');
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBe(textbox);
    expect(textbox.getAttribute('contenteditable')).toBe('true');
  });

  it('names, describes and flags the textbox from the root state', async () => {
    render(
      <>
        <span id="notes-label">Notes label</span>
        <span id="notes-help">Plain text only</span>
        <Harness
          parts={parts}
          invalid
          required
          placeholder="Write here"
          contentProps={{
            id: 'notes',
            'aria-label': undefined,
            'aria-labelledby': 'notes-label',
            'aria-describedby': 'notes-help',
          }}
        />
      </>
    );
    const textbox = await editor();
    expect(textbox.getAttribute('id')).toBe('notes');
    expect(screen.getByRole('textbox', { name: 'Notes label' })).toBe(textbox);
    expect(screen.getByRole('textbox', { description: 'Plain text only' })).toBe(textbox);
    expect(textbox.getAttribute('aria-invalid')).toBe('true');
    expect(textbox.getAttribute('aria-required')).toBe('true');
    expect(textbox.getAttribute('aria-placeholder')).toBe('Write here');
    // The placeholder is a visual hint, not the name.
    expect(screen.getByText('Write here').getAttribute('aria-hidden')).toBe('true');
  });

  it('falls back to the label of the root when the app names nothing', async () => {
    render(
      <Harness
        parts={parts}
        contentProps={{ 'aria-label': undefined }}
        labels={{ editor: 'Editor de notas' }}
      />
    );
    expect(screen.getByRole('textbox', { name: 'Editor de notas' })).toBe(await editor());
  });

  it('hides the placeholder once there is content', async () => {
    render(<Harness parts={parts} value="<p>Hello</p>" placeholder="Write here" />);
    await editor();
    expect(screen.queryByText('Write here')).toBeNull();
  });

  it('renders a named toolbar of pressed-state buttons and history buttons', async () => {
    render(<Harness parts={parts} labels={{ toolbar: 'Formato', bold: 'Negrita' }} />);
    await editor();
    const toolbar = screen.getByRole('toolbar', { name: 'Formato' });
    const bold = screen.getByRole('button', { name: 'Negrita' });
    expect(toolbar.contains(bold)).toBe(true);
    expect(bold.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Italic' }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getByRole('button', { name: 'Underline' }).hasAttribute('aria-pressed')).toBe(
      true
    );
    // Undo and Redo are commands, not toggles, and have nothing to do yet.
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(undo.hasAttribute('aria-pressed')).toBe(false);
    expect((undo as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('group', { name: 'Marks' })).toBeTruthy();
  });

  it('renders nothing for an action whose feature is missing and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Harness parts={parts} features={['bold']} />);
    await editor();
    expect(screen.getByRole('button', { name: 'Bold' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Italic' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"italic" feature'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"history" feature'));
  });

  it('does not recreate the editor for a new array with the same features', async () => {
    const { rerender } = render(<Harness parts={parts} features={['bold', 'italic']} />);
    const first = await editor();
    rerender(<Harness parts={parts} features={['italic', 'bold']} />);
    expect(screen.getByRole('textbox')).toBe(first);
    rerender(<Harness parts={parts} features={['bold']} />);
    // A different set is an explicit remount, which starts a new editor.
    expect(await screen.findByRole('textbox')).not.toBe(first);
  });

  it('keeps the value when the feature set changes', async () => {
    const { rerender } = render(
      <Harness parts={parts} name="notes" defaultValue="<p>kept</p>" features={['bold']} />
    );
    await editor();
    await waitFor(() => expect(mirror()?.value).toBe('<p>kept</p>'));
    rerender(
      <Harness
        parts={parts}
        name="notes"
        defaultValue="<p>kept</p>"
        features={['bold', 'italic']}
      />
    );
    await waitFor(() => expect(mirror()?.value).toBe('<p>kept</p>'));
  });

  it('reports a canonical value: empty documents are an empty string', async () => {
    render(
      <Harness parts={parts} name="notes" value="<p></p><p>   </p>" hasToolbar={false}>
        <Probe parts={parts} />
      </Harness>
    );
    await editor();
    await waitFor(() => expect(readProbe().ready).toBe(true));
    expect(readProbe().value).toBe('');
    expect(readProbe().isEmpty).toBe(true);
    expect(mirror()?.value).toBe('');
  });

  it('keeps formats that are on and drops what the schema does not know', async () => {
    render(
      <Harness
        parts={parts}
        name="notes"
        features={['bold']}
        defaultValue='<h1 onclick="x()">Title</h1><p><strong>a</strong> <em>b</em> <a href="javascript:alert(1)">c</a><script>alert(1)</script></p><img src="x" onerror="alert(1)">'
      />
    );
    await editor();
    await waitFor(() => expect(mirror()?.value).toContain('<strong>a</strong>'));
    const markup = mirror()!.value;
    expect(markup).not.toMatch(/<(h1|em|a|script|img)\b|onclick|onerror|javascript:/);
    expect(markup).toContain('Title');
  });

  it('follows an external value without reporting it as an edit', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Harness parts={parts} name="notes" value="<p>one</p>" onValueChange={onValueChange} />
    );
    await editor();
    await waitFor(() => expect(mirror()?.value).toBe('<p>one</p>'));
    rerender(
      <Harness parts={parts} name="notes" value="<p>two</p>" onValueChange={onValueChange} />
    );
    await waitFor(() => expect(mirror()?.value).toBe('<p>two</p>'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox').textContent).toBe('two');
  });

  it('reports an edit made in the document', async () => {
    const onValueChange = vi.fn();
    render(
      <Harness parts={parts} name="notes" defaultValue="<p>abc</p>" onValueChange={onValueChange} />
    );
    const textbox = await editor();
    await waitFor(() => expect(mirror()?.value).toBe('<p>abc</p>'));
    const paragraph = within(textbox).getByText(/^abc$/);
    await act(async () => {
      paragraph.textContent = 'abcd';
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('<p>abcd</p>'));
    expect(mirror()?.value).toBe('<p>abcd</p>');
  });

  describe('state', () => {
    it('removes editing, focus and submission when disabled', async () => {
      render(
        <form data-slot="form">
          <Harness parts={parts} name="notes" disabled defaultValue="<p>x</p>" />
        </form>
      );
      const textbox = await editor();
      expect(textbox.getAttribute('contenteditable')).toBe('false');
      expect(textbox.getAttribute('aria-disabled')).toBe('true');
      expect(textbox.hasAttribute('tabindex')).toBe(false);
      expect(button('Bold').disabled).toBe(true);
      await waitFor(() => expect(mirror()!.disabled).toBe(true));
      expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).has('notes')).toBe(false);
    });

    it('keeps read-only text focusable, selectable and submittable', async () => {
      render(
        <form data-slot="form">
          <Harness parts={parts} name="notes" readOnly defaultValue="<p>x</p>" />
        </form>
      );
      const textbox = await editor();
      expect(textbox.getAttribute('contenteditable')).toBe('false');
      expect(textbox.getAttribute('aria-readonly')).toBe('true');
      expect(textbox.getAttribute('tabindex')).toBe('0');
      expect(button('Bold').disabled).toBe(true);
      await waitFor(() => expect(mirror()!.disabled).toBe(false));
      expect(mirror()?.value).toBe('<p>x</p>');
      expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('notes')).toBe(
        '<p>x</p>'
      );
    });

    it('guards actions while disabled, read-only or unsupported', async () => {
      const { rerender } = render(
        <Harness parts={parts} features={['bold']}>
          <Probe parts={parts} />
        </Harness>
      );
      await editor();
      await waitFor(() => expect(readProbe().ready).toBe(true));
      const runBold = () => fireEvent.click(screen.getByRole('button', { name: 'Run bold' }));
      runBold();
      expect(readProbe().ranBold).toBe(true);
      rerender(
        <Harness parts={parts} features={['bold']} readOnly>
          <Probe parts={parts} />
        </Harness>
      );
      runBold();
      expect(readProbe().ranBold).toBe(false);
      rerender(
        <Harness parts={parts} features={[]} hasToolbar={false}>
          <Probe parts={parts} />
        </Harness>
      );
      await waitFor(() => expect(readProbe().ready).toBe(true));
      runBold();
      expect(readProbe().ranBold).toBe(false);
    });
  });

  describe('forms', () => {
    function FormHarness({
      onSubmit,
      resetValue = '<p>default</p>',
      isControlled = false,
      onValueChange,
      formId,
      mirrorForm,
    }: {
      onSubmit?: (data: FormData) => void;
      resetValue?: string;
      isControlled?: boolean;
      onValueChange?: (value: string) => void;
      formId?: string;
      mirrorForm?: string;
    }) {
      const [value, setValue] = useState('<p>typed</p>');
      return (
        <>
          <form
            id={formId}
            data-slot="form"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit?.(new FormData(event.currentTarget));
            }}
          >
            <Harness
              parts={parts}
              name="notes"
              form={mirrorForm}
              defaultValue={resetValue}
              value={isControlled ? value : undefined}
              onValueChange={(next) => {
                setValue(next);
                onValueChange?.(next);
              }}
            />
            <button type="submit">Send</button>
            <button type="reset">Reset</button>
          </form>
        </>
      );
    }

    it('submits the HTML under the name once the editor is ready', async () => {
      const onSubmit = vi.fn();
      render(<FormHarness onSubmit={onSubmit} />);
      await editor();
      await waitFor(() => expect(mirror()).not.toBeNull());
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
      expect(onSubmit.mock.calls[0]![0].get('notes')).toBe('<p>default</p>');
    });

    it('restores the default on reset and reports the change', async () => {
      const onValueChange = vi.fn();
      render(<FormHarness isControlled onValueChange={onValueChange} />);
      await editor();
      await waitFor(() => expect(mirror()?.value).toBe('<p>typed</p>'));
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(mirror()?.value).toBe('<p>default</p>'));
      expect(onValueChange).toHaveBeenCalledWith('<p>default</p>');
      expect(screen.getByRole('textbox').textContent).toBe('default');
    });

    it('respects a cancelled reset', async () => {
      render(<FormHarness isControlled />);
      await editor();
      await waitFor(() => expect(mirror()?.value).toBe('<p>typed</p>'));
      screen.getByTestId('form').addEventListener('reset', (event) => event.preventDefault());
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(mirror()?.value).toBe('<p>typed</p>');
    });

    it('resets through a form that owns the mirror by id, outside the root', async () => {
      const onValueChange = vi.fn();
      function External() {
        const [value, setValue] = useState('<p>typed</p>');
        return (
          <>
            <Harness
              parts={parts}
              name="notes"
              form="outer"
              defaultValue="<p>default</p>"
              value={value}
              onValueChange={(next) => {
                setValue(next);
                onValueChange(next);
              }}
            />
            <form id="outer" data-slot="outer" />
          </>
        );
      }
      render(<External />);
      await editor();
      await waitFor(() => expect(mirror()?.value).toBe('<p>typed</p>'));
      expect(mirror()!.form).toBe(screen.getByTestId('outer'));
      act(() => screen.getByTestId<HTMLFormElement>('outer').reset());
      await waitFor(() => expect(mirror()?.value).toBe('<p>default</p>'));
      expect(onValueChange).toHaveBeenCalledWith('<p>default</p>');
    });

    it('follows a form owner that appears or is replaced after mount', async () => {
      function Late({ owner }: { owner: 'first' | 'second' | null }) {
        const [value, setValue] = useState('<p>typed</p>');
        return (
          <>
            <Harness
              parts={parts}
              name="notes"
              form={owner ?? undefined}
              defaultValue="<p>default</p>"
              value={value}
              onValueChange={setValue}
            />
            <form id="first" data-slot="first" />
            <form id="second" data-slot="second" />
          </>
        );
      }
      const { rerender } = render(<Late owner={null} />);
      await editor();
      await waitFor(() => expect(mirror()?.value).toBe('<p>typed</p>'));
      // No form owns the mirror, so no reset reaches it.
      act(() => screen.getByTestId<HTMLFormElement>('first').reset());
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mirror()?.value).toBe('<p>typed</p>');
      rerender(<Late owner="first" />);
      act(() => screen.getByTestId<HTMLFormElement>('first').reset());
      await waitFor(() => expect(mirror()?.value).toBe('<p>default</p>'));
      // After a reset only the new owner counts: a reset of the old one does nothing.
      const paragraph = within(screen.getByRole('textbox')).getByText('default');
      await act(async () => {
        paragraph.textContent = 'edited';
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      await waitFor(() => expect(mirror()?.value).toBe('<p>edited</p>'));
      rerender(<Late owner="second" />);
      act(() => screen.getByTestId<HTMLFormElement>('first').reset());
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mirror()?.value).toBe('<p>edited</p>');
    });

    it('starts a reset as a history boundary', async () => {
      render(<FormHarness />);
      await editor();
      await waitFor(() => expect(mirror()?.value).toBe('<p>default</p>'));
      const textbox = screen.getByRole('textbox');
      const paragraph = within(textbox).getByText('default');
      await act(async () => {
        paragraph.textContent = 'default!';
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      await waitFor(() => expect(mirror()?.value).toBe('<p>default!</p>'));
      expect(button('Undo').disabled).toBe(false);
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(mirror()?.value).toBe('<p>default</p>'));
      await waitFor(() => expect(button('Undo').disabled).toBe(true));
    });
  });
});

describe('rich text editor outside a root', () => {
  it('explains the missing root', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<BaseEditor.RichTextEditorContent aria-label="x" />)).toThrow(
      /inside RichTextEditorRoot/
    );
    error.mockRestore();
  });
});
