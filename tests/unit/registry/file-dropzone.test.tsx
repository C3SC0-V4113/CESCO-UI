import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef, useState, type ReactNode } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import * as AriaDropzone from '@/registry/bases/aria/file-dropzone/file-dropzone';
import * as BaseDropzone from '@/registry/bases/base/file-dropzone/file-dropzone';
import * as RadixDropzone from '@/registry/bases/radix/file-dropzone/file-dropzone';

type Parts = typeof BaseDropzone;
const bases: [string, Parts][] = [
  ['base', BaseDropzone],
  ['radix', RadixDropzone as unknown as Parts],
  ['aria', AriaDropzone as unknown as Parts],
];
type RootProps = Omit<Parameters<Parts['FileDropzone']>[0], 'children'>;

// jsdom has no DataTransfer and does not let a script assign `input.files`, so both are stood in
// for with the smallest versions that keep the assignment observable.
const mirrored = new WeakMap<HTMLInputElement, File[]>();
const original = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files')!;
const originalTransfer = globalThis.DataTransfer;

class FakeDataTransfer {
  list: File[] = [];
  dropEffect = 'none';
  effectAllowed = 'all';
  items = { add: (file: File) => this.list.push(file) };
  get files() {
    return this.list;
  }
}

function installPolyfill() {
  Object.defineProperty(HTMLInputElement.prototype, 'files', {
    configurable: true,
    get(this: HTMLInputElement) {
      return mirrored.get(this) ?? (original.get as () => FileList).call(this);
    },
    set(this: HTMLInputElement, value: File[]) {
      mirrored.set(this, Array.from(value));
    },
  });
  Object.defineProperty(globalThis, 'DataTransfer', {
    configurable: true,
    value: FakeDataTransfer,
  });
}

beforeAll(() => {
  installPolyfill();
  // Parts are found by their data-slot, which every part of this item sets.
  configure({ testIdAttribute: 'data-slot' });
});
afterAll(() => {
  configure({ testIdAttribute: 'data-testid' });
  Object.defineProperty(HTMLInputElement.prototype, 'files', original);
  Object.defineProperty(globalThis, 'DataTransfer', {
    configurable: true,
    value: originalTransfer,
  });
});

const file = (name: string, type = 'application/pdf', size = 10) =>
  new File([new Uint8Array(size)], name, { type });

function transfer(files: File[], types: string[] = ['Files']) {
  return {
    types,
    files,
    items: files.map((item) => ({
      kind: 'file',
      type: item.type,
      getAsFile: () => item,
      webkitGetAsEntry: () => ({ isFile: true, isDirectory: false, name: item.name }),
    })),
    dropEffect: 'none',
    effectAllowed: 'all',
    getData: () => '',
  };
}

function Probe({ parts }: { parts: Parts }) {
  const state = parts.useFileDropzone();
  return (
    <p data-slot="probe">
      {JSON.stringify({
        files: state.files.map((item) => item.name),
        ids: state.entries.map((entry) => entry.id),
        dragging: state.isDragging,
      })}
    </p>
  );
}

function Harness({
  parts,
  children,
  withInput,
  ...props
}: RootProps & { parts: Parts; children?: ReactNode; withInput?: string }) {
  const {
    FileDropzone,
    FileDropzoneArea,
    FileDropzoneErrors,
    FileDropzoneHint,
    FileDropzoneInput,
    FileDropzoneList,
    FileDropzonePrompt,
    FileDropzoneStatus,
    FileDropzoneTrigger,
  } = parts;
  return (
    <FileDropzone {...props}>
      <FileDropzoneArea aria-label="Attachments">
        <FileDropzonePrompt />
        <FileDropzoneTrigger />
        <FileDropzoneHint />
      </FileDropzoneArea>
      {withInput && <FileDropzoneInput name={withInput} />}
      <FileDropzoneErrors />
      <FileDropzoneList />
      <FileDropzoneStatus />
      <Probe parts={parts} />
      {children}
    </FileDropzone>
  );
}

const probe = () =>
  JSON.parse(screen.getByTestId('probe').textContent!) as {
    files: string[];
    ids: string[];
    dragging: boolean;
  };
const area = () => screen.getByTestId('file-dropzone-area');
const status = () => screen.getByRole('status');
// The file chooser is hidden and unnamed, so it is captured when the Browse button opens it.
const chooser = () => {
  const spy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
  try {
    fireEvent.click(screen.getByTestId('file-dropzone-trigger'));
    return spy.mock.contexts[0] as HTMLInputElement;
  } finally {
    spy.mockRestore();
  }
};
// The description a screen reader builds: every id it names must be the id of a rendered part.
const description = (element: HTMLElement, ...parts: HTMLElement[]) => {
  const ids = (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  expect(ids).toEqual(parts.map((part) => part.id));
  return parts.map((part) => part.textContent).join(' ');
};
const mirror = () => screen.getByTestId<HTMLInputElement>('file-dropzone-input');
const choose = (...files: File[]) => fireEvent.change(chooser(), { target: { files } });
const drop = (...files: File[]) => fireEvent.drop(area(), { dataTransfer: transfer(files) });

describe.each(bases)('%s file dropzone', (base, parts) => {
  // React Aria's drop zone puts the name on a hidden button, the other bases on a group.
  const named = (name: string) =>
    base === 'aria' ? screen.getByRole('button', { name }) : screen.getByRole('group', { name });

  it('marks every part with a data-slot', () => {
    render(
      <Harness
        parts={parts}
        multiple
        accept=".pdf"
        withInput="files"
        defaultValue={[file('a.pdf')]}
      />
    );
    const slots = [
      'file-dropzone',
      'file-dropzone-area',
      'file-dropzone-prompt',
      'file-dropzone-trigger',
      'file-dropzone-hint',
      'file-dropzone-input',
      'file-dropzone-list',
      'file-dropzone-item',
      'file-dropzone-remove',
      'file-dropzone-status',
    ];
    const missing = slots.filter((slot) => screen.queryAllByTestId(slot).length === 0);
    expect(missing).toEqual([]);
  });

  it('adds the files chosen with Browse, and the same file can be chosen again', () => {
    render(<Harness parts={parts} multiple />);
    const same = file('a.pdf');
    choose(same);
    expect(probe().files).toEqual(['a.pdf']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(probe().files).toEqual([]);
    choose(same);
    expect(probe().files).toEqual(['a.pdf']);
  });

  it('adds dropped files and shows the active state only for file drags', () => {
    render(<Harness parts={parts} multiple />);
    fireEvent.dragEnter(area(), { dataTransfer: transfer([], ['text/plain']) });
    expect(area().hasAttribute('data-dragging')).toBe(false);
    fireEvent.dragEnter(area(), { dataTransfer: transfer([file('a.pdf')]) });
    expect(area().hasAttribute('data-dragging')).toBe(true);
    expect(screen.getByText('Drop to add files')).toBeTruthy();
    // Entering a child and leaving it must not clear the state.
    const prompt = within(area()).getByText('Drop to add files');
    fireEvent.dragEnter(prompt, { dataTransfer: transfer([file('a.pdf')]) });
    fireEvent.dragLeave(prompt, { dataTransfer: transfer([file('a.pdf')]) });
    expect(area().hasAttribute('data-dragging')).toBe(true);
    fireEvent.dragLeave(area(), { dataTransfer: transfer([file('a.pdf')]) });
    expect(area().hasAttribute('data-dragging')).toBe(false);
    drop(file('b.pdf'), file('c.pdf'));
    return waitFor(() => expect(probe().files).toEqual(['b.pdf', 'c.pdf']));
  });

  it('cancels the navigation of a file drop even when the area is disabled', () => {
    render(<Harness parts={parts} multiple disabled />);
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: transfer([file('a.pdf')]) });
    act(() => {
      area().dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(probe().files).toEqual([]);
    const text = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(text, 'dataTransfer', { value: transfer([], ['text/plain']) });
    act(() => {
      area().dispatchEvent(text);
    });
    expect(text.defaultPrevented).toBe(false);
  });

  it('ignores a dropped directory without an error', async () => {
    render(<Harness parts={parts} multiple />);
    const folder = {
      kind: 'file',
      type: '',
      getAsFile: () => file('folder', ''),
      webkitGetAsEntry: () => ({ isFile: false, isDirectory: true, name: 'folder' }),
    };
    const data = transfer([file('a.pdf')]);
    data.items.unshift(folder as (typeof data.items)[number]);
    fireEvent.drop(area(), { dataTransfer: data });
    await waitFor(() => expect(probe().files).toEqual(['a.pdf']));
    expect(screen.queryByTestId('file-dropzone-errors')).toBeNull();
  });

  it('rejects files with visible text, one announcement and onReject', async () => {
    const onReject = vi.fn();
    render(
      <Harness
        parts={parts}
        multiple
        accept=".pdf"
        maxSize={100}
        maxFiles={2}
        onReject={onReject}
      />
    );
    choose(
      file('a.pdf'),
      file('b.exe', 'application/x-msdownload'),
      file('big.pdf', '', 500),
      file('c.pdf'),
      file('d.pdf')
    );
    expect(probe().files).toEqual(['a.pdf', 'c.pdf']);
    const errors = screen.getByTestId('file-dropzone-errors');
    expect(errors.textContent).toContain('b.exe was not added: the file type is not allowed');
    expect(errors.textContent).toContain('big.pdf was not added: the file is larger than 100 byte');
    expect(errors.textContent).toContain('d.pdf was not added: only 2 files can be added');
    expect(onReject).toHaveBeenCalledTimes(1);
    expect(onReject.mock.calls[0][0].map((item: { reasons: string[] }) => item.reasons)).toEqual([
      ['file-invalid-type'],
      ['file-too-large'],
      ['too-many-files'],
    ]);
    await waitFor(() => expect(status().textContent).toContain('2 files added: a.pdf, c.pdf'));
    expect(status().textContent).toContain('b.exe was not added');
    // The trigger is described by the hint and the errors.
    const trigger = screen.getByRole('button', { name: 'Browse files' });
    const describedBy = trigger.getAttribute('aria-describedby')!.split(' ');
    expect(describedBy).toContain(errors.id);
    expect(describedBy).toContain(screen.getByTestId('file-dropzone-hint').id);
    // The next change clears the text.
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(screen.queryByTestId('file-dropzone-errors')).toBeNull();
  });

  it('announces a batch that was entirely rejected, and keeps the value', async () => {
    render(<Harness parts={parts} accept=".pdf" defaultValue={[file('old.pdf')]} />);
    choose(file('bad.exe', ''));
    expect(probe().files).toEqual(['old.pdf']);
    await waitFor(() => expect(status().textContent).toContain('bad.exe was not added'));
  });

  it('replaces the file in single mode and rejects the extras', () => {
    render(<Harness parts={parts} defaultValue={[file('old.pdf')]} />);
    choose(file('a.pdf'), file('b.pdf'));
    expect(probe().files).toEqual(['a.pdf']);
    expect(screen.getByTestId('file-dropzone-errors').textContent).toContain(
      'b.pdf was not added: only one file can be chosen at a time'
    );
  });

  it('keeps one id per occurrence, including a repeated File', () => {
    render(<Harness parts={parts} multiple />);
    const same = file('same.pdf');
    choose(same);
    const [first] = probe().ids;
    choose(same);
    const { ids, files } = probe();
    expect(files).toEqual(['same.pdf', 'same.pdf']);
    expect(ids[0]).toBe(first);
    expect(new Set(ids).size).toBe(2);
  });

  it('works controlled, and a refused change keeps the files and the focus', () => {
    const onValueChange = vi.fn();
    const a = file('a.pdf');
    render(<Harness parts={parts} multiple value={[a]} onValueChange={onValueChange} />);
    const remove = screen.getByRole('button', { name: 'Remove a.pdf' });
    remove.focus();
    fireEvent.click(remove);
    expect(onValueChange).toHaveBeenCalledWith([]);
    expect(probe().files).toEqual(['a.pdf']);
    expect(remove).toHaveFocus();
    choose(file('b.pdf'));
    expect(onValueChange).toHaveBeenLastCalledWith([a, expect.objectContaining({ name: 'b.pdf' })]);
    expect(probe().files).toEqual(['a.pdf']);
  });

  it('follows a controlled value and keeps ids across re-renders', () => {
    const a = file('a.pdf');
    const b = file('b.pdf');
    function Controlled() {
      const [value, setValue] = useState<File[]>([a]);
      return (
        <Harness parts={parts} multiple value={value} onValueChange={setValue}>
          <button type="button" onClick={() => setValue([b, a])}>
            Swap
          </button>
        </Harness>
      );
    }
    render(<Controlled />);
    const [idA] = probe().ids;
    fireEvent.click(screen.getByRole('button', { name: 'Swap' }));
    expect(probe().files).toEqual(['b.pdf', 'a.pdf']);
    expect(probe().ids[1]).toBe(idA);
    choose(file('c.pdf'));
    expect(probe().files).toEqual(['b.pdf', 'a.pdf', 'c.pdf']);
  });

  it('moves focus to the next Remove, then the previous one, then Browse', () => {
    render(
      <Harness
        parts={parts}
        multiple
        defaultValue={[file('a.pdf'), file('b.pdf'), file('c.pdf')]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove b.pdf' }));
    expect(screen.getByRole('button', { name: 'Remove c.pdf' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Remove c.pdf' }));
    expect(screen.getByRole('button', { name: 'Remove a.pdf' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(screen.getByRole('button', { name: 'Browse files' })).toHaveFocus();
    expect(status().textContent).toBe('a.pdf removed, 0 files remaining');
  });

  it('renders the list as a list of list items', () => {
    render(<Harness parts={parts} multiple defaultValue={[file('a.pdf'), file('b.pdf')]} />);
    const list = screen.getByRole('list', { name: 'Selected files' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getAllByTestId('attachment')).toHaveLength(2);
  });

  it('restores the default value on a native reset, and not on a cancelled one', async () => {
    const onValueChange = vi.fn();
    render(
      <form data-slot="form">
        <Harness
          parts={parts}
          multiple
          withInput="files"
          defaultValue={[file('default.pdf')]}
          onValueChange={onValueChange}
        />
      </form>
    );
    choose(file('extra.pdf'));
    expect(probe().files).toEqual(['default.pdf', 'extra.pdf']);
    const form = screen.getByTestId('form') as HTMLFormElement;
    const cancel = (event: Event) => event.preventDefault();
    form.addEventListener('reset', cancel);
    act(() => {
      form.reset();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(probe().files).toEqual(['default.pdf', 'extra.pdf']);
    form.removeEventListener('reset', cancel);
    act(() => {
      form.reset();
    });
    await waitFor(() => expect(probe().files).toEqual(['default.pdf']));
    expect(onValueChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ name: 'default.pdf' }),
    ]);
    await waitFor(() =>
      expect(Array.from(mirror().files ?? []).map((item) => item.name)).toEqual(['default.pdf'])
    );
  });

  it('empties a controlled dropzone only through the owner on reset', async () => {
    const onValueChange = vi.fn();
    render(
      <form data-slot="form">
        <Harness parts={parts} multiple value={[file('a.pdf')]} onValueChange={onValueChange} />
      </form>
    );
    act(() => {
      (screen.getByTestId('form') as HTMLFormElement).reset();
    });
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith([]));
    expect(probe().files).toEqual(['a.pdf']);
  });

  it('mirrors the files into the named hidden input for a native submit', () => {
    render(
      <form>
        <Harness parts={parts} multiple withInput="attachments" />
      </form>
    );
    expect(mirror().name).toBe('attachments');
    expect(mirror().hidden).toBe(true);
    expect(mirror().getAttribute('aria-hidden')).toBe('true');
    expect(mirror().tabIndex).toBe(-1);
    expect(mirror().required).toBe(false);
    choose(file('a.pdf'), file('b.pdf'));
    expect(Array.from(mirror().files ?? []).map((item) => item.name)).toEqual(['a.pdf', 'b.pdf']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(Array.from(mirror().files ?? []).map((item) => item.name)).toEqual(['b.pdf']);
  });

  it('adds nothing through the mirror and does not open a chooser', () => {
    render(<Harness parts={parts} multiple withInput="attachments" />);
    fireEvent.change(mirror(), { target: { files: [file('x.pdf')] } });
    expect(probe().files).toEqual([]);
  });

  it('supports an input outside the form through the form attribute', () => {
    const { FileDropzone, FileDropzoneInput } = parts;
    render(
      <>
        <form id="outside" data-slot="outside-form" />
        <FileDropzone>
          <FileDropzoneInput name="far" form="outside" />
        </FileDropzone>
      </>
    );
    expect(mirror().form).toBe(screen.getByTestId('outside-form'));
  });

  it('resets only through the live owner of the input, and the old owner does nothing', async () => {
    const { FileDropzone, FileDropzoneInput } = parts;
    const onValueChange = vi.fn();
    function Page({ target }: { target: string }) {
      return (
        <>
          <form id="first" data-slot="first-form" />
          <form id="second" data-slot="second-form" />
          <FileDropzone defaultValue={[file('kept.pdf')]} onValueChange={onValueChange}>
            <FileDropzoneInput name="far" form={target} />
          </FileDropzone>
        </>
      );
    }
    const { rerender } = render(<Page target="first" />);
    fireEvent.reset(screen.getByTestId('first-form'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
    rerender(<Page target="second" />);
    fireEvent.reset(screen.getByTestId('first-form'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    fireEvent.reset(screen.getByTestId('second-form'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(2));
  });

  it('follows an owner that is replaced or mounted later without a render', async () => {
    const { FileDropzone, FileDropzoneInput } = parts;
    const onValueChange = vi.fn();
    render(
      <FileDropzone defaultValue={[file('kept.pdf')]} onValueChange={onValueChange}>
        <FileDropzoneInput name="far" form="late" />
      </FileDropzone>
    );
    // No form owns the input yet.
    expect(mirror().form).toBeNull();
    const mount = (slot: string) => {
      const form = document.createElement('form');
      form.id = 'late';
      form.dataset.slot = slot;
      document.body.append(form);
      return form;
    };
    const first = mount('late-first');
    expect(mirror().form).toBe(first);
    fireEvent.reset(first);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
    // A new form with the same id takes the input over. The old one stays attached, renamed, so
    // the check below fails if the old owner were still listened to.
    first.id = 'old';
    const second = mount('late-second');
    expect(mirror().form).toBe(second);
    fireEvent.reset(first);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    fireEvent.reset(second);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(2));
    first.remove();
    second.remove();
  });

  it('ignores the enclosing form when the input belongs to another one', async () => {
    const { FileDropzone, FileDropzoneInput } = parts;
    const onValueChange = vi.fn();
    render(
      <>
        <form id="owner" data-slot="owner-form" />
        <form data-slot="enclosing-form">
          <FileDropzone defaultValue={[file('kept.pdf')]} onValueChange={onValueChange}>
            <FileDropzoneInput name="far" form="owner" />
          </FileDropzone>
        </form>
      </>
    );
    fireEvent.reset(screen.getByTestId('enclosing-form'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.reset(screen.getByTestId('owner-form'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
  });

  it('resets through any of several inputs, and not through the enclosing form', async () => {
    const { FileDropzone, FileDropzoneInput } = parts;
    const onValueChange = vi.fn();
    render(
      <>
        <form id="one" data-slot="one-form" />
        <form id="two" data-slot="two-form" />
        <form data-slot="enclosing-form">
          <FileDropzone defaultValue={[file('kept.pdf')]} onValueChange={onValueChange}>
            <FileDropzoneInput name="a" form="one" />
            <FileDropzoneInput name="b" form="two" />
          </FileDropzone>
        </form>
      </>
    );
    fireEvent.reset(screen.getByTestId('enclosing-form'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.reset(screen.getByTestId('one-form'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
    fireEvent.reset(screen.getByTestId('two-form'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(2));
  });

  it('resets through a form inside a shadow root', async () => {
    const { FileDropzone, FileDropzoneInput } = parts;
    const onValueChange = vi.fn();
    const host = document.createElement('div');
    document.body.append(host);
    const container = document.createElement('div');
    host.attachShadow({ mode: 'open' }).append(container);
    // A reset event is not composed, so it never leaves the shadow root.
    render(
      <form data-slot="shadow-form">
        <FileDropzone defaultValue={[file('kept.pdf')]} onValueChange={onValueChange}>
          <FileDropzoneInput name="a" />
        </FileDropzone>
      </form>,
      { container }
    );
    fireEvent.reset(within(container).getByTestId('shadow-form'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
    host.remove();
  });

  it('flags the mirror as unsupported when DataTransfer is missing', () => {
    Object.defineProperty(globalThis, 'DataTransfer', { configurable: true, value: undefined });
    try {
      render(
        <Harness parts={parts} multiple withInput="attachments" defaultValue={[file('a.pdf')]} />
      );
      expect(mirror().hasAttribute('data-unsupported')).toBe(true);
      expect(probe().files).toEqual(['a.pdf']);
    } finally {
      Object.defineProperty(globalThis, 'DataTransfer', {
        configurable: true,
        value: FakeDataTransfer,
      });
    }
  });

  it('omits a disabled dropzone from the form and ignores every way in', () => {
    render(
      <Harness
        parts={parts}
        multiple
        disabled
        withInput="attachments"
        defaultValue={[file('a.pdf')]}
      />
    );
    expect(mirror().disabled).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Browse files' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Remove a.pdf' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(area().hasAttribute(base === 'aria' ? 'data-disabled' : 'aria-disabled')).toBe(true);
    drop(file('b.pdf'));
    expect(probe().files).toEqual(['a.pdf']);
  });

  it('only points at the hint and errors while they are rendered', () => {
    const { FileDropzone, FileDropzoneArea, FileDropzoneHint, FileDropzoneTrigger } = parts;
    render(
      <FileDropzone accept=".pdf">
        <FileDropzoneArea aria-label="Attachments">
          <FileDropzoneTrigger />
          <FileDropzoneHint>{''}</FileDropzoneHint>
        </FileDropzoneArea>
      </FileDropzone>
    );
    const trigger = screen.getByTestId('file-dropzone-trigger');
    expect(trigger.getAttribute('aria-describedby')).toBeNull();
    choose(file('bad.exe', 'application/x-msdownload'));
    // There is no Errors part, so the Browse button must not point at one.
    expect(trigger.getAttribute('aria-describedby')).toBeNull();
  });

  it('renders rejection text with the labels of the current render', () => {
    const rejected = (language: string) => (name: string) => `${language}: ${name}`;
    const { rerender } = render(
      <Harness parts={parts} accept=".pdf" labels={{ rejected: rejected('en') }} />
    );
    choose(file('bad.exe', 'application/x-msdownload'));
    expect(screen.getByTestId('file-dropzone-errors').textContent).toBe('en: bad.exe');
    rerender(<Harness parts={parts} accept=".pdf" labels={{ rejected: rejected('es') }} />);
    expect(screen.getByTestId('file-dropzone-errors').textContent).toBe('es: bad.exe');
  });

  it('does not add files from a paste', async () => {
    render(<Harness parts={parts} multiple />);
    const trigger = screen.getByRole('button', { name: 'Browse files' });
    // React Aria's drop zone has a hidden button that takes paste when focused.
    const hidden =
      within(area())
        .getAllByRole('button')
        .find((button) => !button.hasAttribute('data-slot')) ?? trigger;
    act(() => hidden.focus());
    const clipboardData = transfer([file('shot.png', 'image/png')]);
    fireEvent.paste(hidden, { clipboardData });
    // React Aria reads pasted files asynchronously, so let that path finish before asserting.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(probe().files).toEqual([]);
  });

  it('points Browse at the ids the hint and errors actually render', () => {
    const { FileDropzone, FileDropzoneArea, FileDropzoneErrors, FileDropzoneHint } = parts;
    render(
      <FileDropzone accept=".pdf">
        <FileDropzoneArea aria-label="Attachments">
          <parts.FileDropzoneTrigger />
          <FileDropzoneHint id="my-limits" />
        </FileDropzoneArea>
        <FileDropzoneErrors id="my-errors" />
      </FileDropzone>
    );
    const trigger = screen.getByRole('button', { name: 'Browse files' });
    const hint = screen.getByTestId('file-dropzone-hint').textContent!;
    expect(trigger.getAttribute('aria-describedby')).toBe('my-limits');
    expect(description(trigger, screen.getByTestId('file-dropzone-hint'))).toBe(hint);
    choose(file('bad.exe', 'application/x-msdownload'));
    expect(trigger.getAttribute('aria-describedby')).toBe('my-limits my-errors');
    const errors = screen.getByTestId('file-dropzone-errors');
    expect(description(trigger, screen.getByTestId('file-dropzone-hint'), errors)).toBe(
      `${hint} ${errors.textContent}`
    );
  });

  it('does not move focus when a refusing parent rerenders with inline Remove refs', () => {
    const { FileDropzone, FileDropzoneItem, FileDropzoneList, FileDropzoneRemove } = parts;
    const files = [file('a.pdf'), file('b.pdf'), file('c.pdf')];
    function Refusing() {
      const [, setTick] = useState(0);
      return (
        <FileDropzone multiple value={files} onValueChange={() => setTick((tick) => tick + 1)}>
          <FileDropzoneList>
            {(entry) => (
              <FileDropzoneItem entry={entry}>
                <FileDropzoneRemove ref={() => undefined} />
              </FileDropzoneItem>
            )}
          </FileDropzoneList>
        </FileDropzone>
      );
    }
    render(<Refusing />);
    const focused: string[] = [];
    const record = (event: FocusEvent) =>
      focused.push((event.target as HTMLElement).getAttribute('aria-label') ?? '');
    document.addEventListener('focusin', record);
    const remove = screen.getByRole('button', { name: 'Remove b.pdf' });
    act(() => remove.focus());
    fireEvent.click(remove);
    document.removeEventListener('focusin', record);
    expect(screen.getAllByTestId('file-dropzone-item')).toHaveLength(3);
    expect(focused).toEqual(['Remove b.pdf']);
    expect(remove).toHaveFocus();
  });

  it('forwards a Remove ref, runs its cleanup and follows a changed ref', () => {
    const { FileDropzone, FileDropzoneItem, FileDropzoneList, FileDropzoneRemove } = parts;
    const cleanup = vi.fn();
    const first = vi.fn(() => cleanup);
    const second = vi.fn();
    const objectRef = createRef<HTMLButtonElement>();
    const files = [file('a.pdf')];
    const page = (ref: Parameters<typeof FileDropzoneRemove>[0]['ref']) => (
      <FileDropzone multiple value={files}>
        <FileDropzoneList>
          {(entry) => (
            <FileDropzoneItem entry={entry}>
              <FileDropzoneRemove ref={ref} />
            </FileDropzoneItem>
          )}
        </FileDropzoneList>
      </FileDropzone>
    );
    const { rerender, unmount } = render(page(first));
    const button = screen.getByRole('button', { name: 'Remove a.pdf' });
    expect(first).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledWith(button);
    rerender(page(objectRef));
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
    expect(objectRef.current).toBe(button);
    rerender(page(second));
    expect(objectRef.current).toBeNull();
    expect(second).toHaveBeenCalledWith(button);
    unmount();
    expect(second).toHaveBeenLastCalledWith(null);
  });

  it('forwards a ref on the area and keeps the paste guard', async () => {
    const ref = createRef<HTMLDivElement>();
    const { FileDropzone, FileDropzoneArea, FileDropzoneTrigger } = parts;
    render(
      <FileDropzone multiple>
        <FileDropzoneArea ref={ref} aria-label="Attachments">
          <FileDropzoneTrigger />
        </FileDropzoneArea>
        <Probe parts={parts} />
      </FileDropzone>
    );
    expect(ref.current).toBe(area());
    const hidden =
      within(area())
        .getAllByRole('button')
        .find((button) => !button.hasAttribute('data-slot')) ??
      screen.getByTestId('file-dropzone-trigger');
    act(() => hidden.focus());
    fireEvent.paste(hidden, { clipboardData: transfer([file('shot.png', 'image/png')]) });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(probe().files).toEqual([]);
  });

  it('overrides every generated string with labels', async () => {
    render(
      <Harness
        parts={parts}
        multiple
        accept=".pdf"
        maxSize={100}
        labels={{
          area: 'Zona',
          drop: 'Suelta aquí',
          dropActive: 'Suelta ya',
          browse: 'Elegir',
          list: 'Elegidos',
          remove: (name) => `Quitar ${name}`,
          formatSize: (bytes) => `${bytes} B`,
          hint: () => 'Solo PDF',
          added: (count) => `${count} añadidos`,
          removed: (name) => `${name} quitado`,
          rejected: (name) => `${name} no`,
        }}
      />
    );
    expect(named('Attachments')).toBeTruthy();
    expect(screen.getByText('Suelta aquí')).toBeTruthy();
    expect(screen.getByText('Solo PDF')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Elegir' })).toBeTruthy();
    choose(file('a.pdf'), file('b.exe', ''));
    expect(screen.getByRole('list', { name: 'Elegidos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Quitar a.pdf' })).toBeTruthy();
    expect(screen.getByText('10 B')).toBeTruthy();
    await waitFor(() => expect(status().textContent).toBe('1 añadidos. b.exe no'));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar a.pdf' }));
    await waitFor(() => expect(status().textContent).toBe('a.pdf quitado'));
  });

  it('names the area with the default label', () => {
    const { FileDropzone, FileDropzoneArea } = parts;
    render(
      <FileDropzone>
        <FileDropzoneArea />
      </FileDropzone>
    );
    expect(named('File upload')).toBeTruthy();
  });

  it('renders progress only for a finite value, clamped to 0..100', () => {
    const { FileDropzoneItem, FileDropzoneList, FileDropzoneProgress, FileDropzoneRemove } = parts;
    function Rows({ value }: { value: number }) {
      return (
        <Harness parts={parts} multiple defaultValue={[file('a.pdf')]}>
          <FileDropzoneList aria-label="Uploads">
            {(entry) => (
              <FileDropzoneItem entry={entry} state="uploading" description="Uploading">
                <FileDropzoneRemove />
                <FileDropzoneProgress value={value} />
              </FileDropzoneItem>
            )}
          </FileDropzoneList>
        </Harness>
      );
    }
    const { rerender } = render(<Rows value={140} />);
    const bar = screen.getByRole('progressbar', { name: 'Upload progress for a.pdf' });
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
    expect(
      screen.getAllByTestId('attachment').map((item) => item.getAttribute('data-state'))
    ).toContain('uploading');
    rerender(<Rows value={Number.NaN} />);
    expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
  });

  it('works standalone with a trigger and no area', () => {
    const { FileDropzone, FileDropzoneTrigger } = parts;
    const onValueChange = vi.fn();
    render(
      <FileDropzone onValueChange={onValueChange}>
        <FileDropzoneTrigger>Pick</FileDropzoneTrigger>
      </FileDropzone>
    );
    choose(file('a.pdf'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('forwards the ref and blur of the trigger', () => {
    const { FileDropzone, FileDropzoneTrigger } = parts;
    const ref = createRef<HTMLButtonElement>();
    const onBlur = vi.fn();
    render(
      <FileDropzone>
        <FileDropzoneTrigger ref={ref} onBlur={onBlur} aria-invalid />
      </FileDropzone>
    );
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Browse files' }));
    act(() => ref.current!.focus());
    act(() => ref.current!.blur());
    expect(onBlur).toHaveBeenCalled();
    expect(ref.current!.getAttribute('aria-invalid')).toBe('true');
  });

  it('throws a clear error outside the root', () => {
    const { FileDropzoneTrigger } = parts;
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<FileDropzoneTrigger />)).toThrow('inside <FileDropzone>');
    spy.mockRestore();
  });
});
