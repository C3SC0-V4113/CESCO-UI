import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/label-picker/label-picker';
import * as Base from '@/registry/bases/base/label-picker/label-picker';
import * as Radix from '@/registry/bases/radix/label-picker/label-picker';

import type { Label, LabelColor } from '@/registry/shared/lib/label-palette';

configure({ asyncUtilTimeout: 4000 });

// Radix measures a radio inside a form with a ResizeObserver, which jsdom does not have.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
);

// Base UI and Radix radios are role=radio elements (aria-checked), React Aria's is a real input.
const isChecked = (item: HTMLElement) =>
  item.getAttribute('aria-checked') === 'true' || (item as HTMLInputElement).checked === true;

type Api = typeof Base | typeof Aria;
type RootProps = Omit<ComponentProps<typeof Base.LabelPickerRoot>, 'children' | 'options'>;

const labels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'destructive' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
  { id: 'chore', name: 'Chore', color: { token: 'chart-5' } },
];

function type(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') fireEvent.change(input, { target: { value } });
  else fireEvent.input(input, { target: { value }, inputType: 'insertText' });
}

function Picker({ api, children, ...props }: RootProps & { api: Api; children?: ReactNode }) {
  return (
    <api.LabelPickerRoot options={labels} {...props}>
      <api.LabelPickerChips>
        <api.LabelPickerChipList />
        <api.LabelPickerInput aria-label="Labels" />
      </api.LabelPickerChips>
      <api.LabelPickerContent>
        <api.LabelPickerEmpty />
        <api.LabelPickerList />
      </api.LabelPickerContent>
      <api.LabelPickerCreateTrigger />
      <api.LabelPickerCreateDialog />
      {children}
    </api.LabelPickerRoot>
  );
}

const created = (draft: { name: string; color: LabelColor }): Label => ({
  ...draft,
  id: `id-${draft.name.toLowerCase()}`,
});

const openDialog = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'New label' }));
  return screen.findByRole('dialog', { name: 'Create label' });
};
const nameField = (dialog: HTMLElement) => within(dialog).getByRole('textbox', { name: 'Name' });
const submit = (dialog: HTMLElement) =>
  fireEvent.click(within(dialog).getByRole('button', { name: /^(Create|Creating label)$/ }));
const radio = (dialog: HTMLElement, name: string) => within(dialog).getByRole('radio', { name });

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('LabelPickerCreateDialog %s', (apiName, api) => {
  it('opens from the trigger with a named form, the name focused and the next color checked', async () => {
    render(<Picker api={api} onCreate={created} />);
    const dialog = await openDialog();
    await waitFor(() => expect(nameField(dialog).matches(':focus')).toBe(true));
    const group = within(dialog).getByRole('radiogroup', { name: 'Color' });
    expect(within(group).getAllByRole('radio')).toHaveLength(7);
    for (const name of [
      'Color 1',
      'Color 2',
      'Color 3',
      'Color 4',
      'Color 5',
      'Color 6',
      'Color 7',
    ])
      expect(within(group).getByRole('radio', { name })).toBeTruthy();
    // Bug (7), Feature (2) and Chore (5) are used: the first free palette color is Color 1.
    expect(isChecked(radio(dialog, 'Color 1'))).toBe(true);
    expect(within(group).getAllByRole('radio', { checked: true })).toHaveLength(1);
  });

  it('creates with the typed name and the chosen color, selects it and closes', async () => {
    const onCreate = vi.fn(created);
    const onValueChange = vi.fn();
    render(<Picker api={api} onCreate={onCreate} onValueChange={onValueChange} />);
    const dialog = await openDialog();
    fireEvent.change(nameField(dialog), { target: { value: '  Perf  ' } });
    fireEvent.click(radio(dialog, 'Color 3'));
    submit(dialog);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['id-perf']));
    expect(onCreate).toHaveBeenCalledWith({ name: 'Perf', color: { token: 'chart-3' } });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('asks for a name and keeps the dialog open', async () => {
    const onCreate = vi.fn(created);
    render(<Picker api={api} onCreate={onCreate} />);
    const dialog = await openDialog();
    submit(dialog);
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toBe('Enter a name for the label');
    expect(nameField(dialog).getAttribute('aria-invalid')).toBe('true');
    expect(nameField(dialog).getAttribute('aria-describedby')).toBe(alert.id);
    expect(nameField(dialog).matches(':focus')).toBe(true);
    expect(onCreate).not.toHaveBeenCalled();
    // Typing clears the error.
    fireEvent.change(nameField(dialog), { target: { value: 'P' } });
    expect(within(dialog).queryByRole('alert')).toBeNull();
  });

  it('rejects a name that already exists, ignoring case and spaces', async () => {
    const onCreate = vi.fn(created);
    render(<Picker api={api} onCreate={onCreate} />);
    const dialog = await openDialog();
    fireEvent.change(nameField(dialog), { target: { value: ' bug ' } });
    submit(dialog);
    expect((await within(dialog).findByRole('alert')).textContent).toBe(
      'A label named "bug" already exists'
    );
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('shows a pending state and cannot be dismissed while onCreate runs', async () => {
    let finish: (label: Label) => void = () => {};
    const onCreate = vi.fn(
      (draft: { name: string; color: LabelColor }) =>
        new Promise<Label>((resolve) => {
          finish = () => resolve(created(draft));
        })
    );
    const onValueChange = vi.fn();
    render(<Picker api={api} onCreate={onCreate} onValueChange={onValueChange} />);
    const dialog = await openDialog();
    fireEvent.change(nameField(dialog), { target: { value: 'Slow' } });
    submit(dialog);
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Creating label' })).toBeTruthy()
    );
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Create label' })).toBeTruthy();
    // A second submit while pending does not create twice.
    submit(dialog);
    expect(onCreate).toHaveBeenCalledTimes(1);
    await act(async () => finish(created({ name: 'Slow', color: { token: 'chart-1' } })));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['id-slow']));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the dialog open with an error when onCreate rejects, then creates on retry', async () => {
    const onCreate = vi
      .fn()
      .mockRejectedValueOnce(new Error('nope'))
      .mockImplementation((draft) => created(draft));
    const onValueChange = vi.fn();
    render(<Picker api={api} onCreate={onCreate} onValueChange={onValueChange} />);
    const dialog = await openDialog();
    fireEvent.change(nameField(dialog), { target: { value: 'Flaky' } });
    submit(dialog);
    const error = await within(dialog).findByText('Could not create label "Flaky". Try again.');
    expect(error.getAttribute('role')).toBe('alert');
    expect(screen.getByRole('dialog', { name: 'Create label' })).toBeTruthy();
    expect(nameField(dialog)).toHaveProperty('value', 'Flaky');
    expect(onValueChange).not.toHaveBeenCalled();
    submit(dialog);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['id-flaky']));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens from the Create row with the typed text and creates only on submit', async () => {
    const onCreate = vi.fn(created);
    render(<Picker api={api} onCreate={onCreate} />);
    act(() => screen.getByRole('combobox', { name: 'Labels' }).focus());
    type(apiName, screen.getByRole('combobox', { name: 'Labels' }), 'Docs');
    fireEvent.click(await screen.findByRole('option', { name: 'Create label "Docs"' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create label' });
    expect(nameField(dialog)).toHaveProperty('value', 'Docs');
    expect(onCreate).not.toHaveBeenCalled();
    submit(dialog);
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(onCreate).toHaveBeenCalledWith({ name: 'Docs', color: { token: 'chart-1' } });
  });

  it('creates instantly from the Create row when no dialog is mounted', async () => {
    const onCreate = vi.fn(created);
    render(
      <api.LabelPickerRoot options={labels} onCreate={onCreate}>
        <api.LabelPickerChips>
          <api.LabelPickerChipList />
          <api.LabelPickerInput aria-label="Labels" />
        </api.LabelPickerChips>
        <api.LabelPickerContent>
          <api.LabelPickerList />
        </api.LabelPickerContent>
      </api.LabelPickerRoot>
    );
    act(() => screen.getByRole('combobox', { name: 'Labels' }).focus());
    type(apiName, screen.getByRole('combobox', { name: 'Labels' }), 'Docs');
    fireEvent.click(await screen.findByRole('option', { name: 'Create label "Docs"' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not submit the form that wraps the picker', async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onValueChange = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Picker api={api} onCreate={created} onValueChange={onValueChange} />
      </form>
    );
    const dialog = await openDialog();
    fireEvent.change(nameField(dialog), { target: { value: 'Inner' } });
    submit(dialog);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['id-inner']));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('overrides every string through labels', async () => {
    render(
      <Picker
        api={api}
        onCreate={created}
        labels={{
          createTrigger: 'Nueva etiqueta',
          createTitle: 'Crear etiqueta',
          createDescription: 'Nombre y color.',
          nameLabel: 'Nombre',
          colorLabel: 'Colores',
          colorName: (entry) => `Tono ${entry.token}`,
          createCancel: 'Cancelar',
          createSubmit: 'Crear',
          nameRequired: 'Falta el nombre',
        }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Nueva etiqueta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Crear etiqueta' });
    expect(within(dialog).getByRole('textbox', { name: 'Nombre' })).toBeTruthy();
    expect(within(dialog).getByRole('radiogroup', { name: 'Colores' })).toBeTruthy();
    expect(within(dialog).getByRole('radio', { name: 'Tono chart-3' })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear' }));
    expect((await within(dialog).findByRole('alert')).textContent).toBe('Falta el nombre');
  });

  it('gives focus back to the button that opened the dialog', async () => {
    render(<Picker api={api} onCreate={created} />);
    const trigger = screen.getByRole('button', { name: 'New label' });
    act(() => trigger.focus());
    const dialog = await openDialog();
    await waitFor(() => expect(nameField(dialog).matches(':focus')).toBe(true));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger.matches(':focus')).toBe(true));
  });

  it('describes the dialog with its description and has no close button of its own', async () => {
    render(<Picker api={api} onCreate={created} />);
    const dialog = await openDialog();
    const description = within(dialog).getByText('Give the label a name and a color.');
    expect(dialog.getAttribute('aria-describedby')).toBe(description.id);
    // Cancel is the way out: the vendored close button has a fixed English name.
    expect(within(dialog).queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('goes back to a swatch when a valid custom hex is cleared', async () => {
    const onCreate = vi.fn(created);
    render(<Picker api={api} onCreate={onCreate} />);
    const dialog = await openDialog();
    fireEvent.click(radio(dialog, 'Color 4'));
    const field = within(dialog).getByRole('textbox', { name: 'Custom color' });
    fireEvent.change(field, { target: { value: '3b82f6' } });
    expect(within(dialog).queryAllByRole('radio', { checked: true })).toHaveLength(0);
    fireEvent.change(field, { target: { value: '' } });
    // The swatch that was picked before the hex is the color again, visibly checked.
    expect(isChecked(radio(dialog, 'Color 4'))).toBe(true);
    fireEvent.change(nameField(dialog), { target: { value: 'Cleared' } });
    submit(dialog);
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(onCreate).toHaveBeenCalledWith({ name: 'Cleared', color: { token: 'chart-4' } });
  });

  it('overrides the validation, pending and error strings', async () => {
    let fail = true;
    const onCreate = vi.fn((draft: { name: string; color: LabelColor }) =>
      fail ? Promise.reject(new Error('no')) : Promise.resolve(created(draft))
    );
    render(
      <Picker
        api={api}
        onCreate={onCreate}
        labels={{
          customColorLabel: 'Color propio',
          customColorHint: 'Tres o seis cifras',
          customColorPlaceholder: 'por ejemplo 3b82f6',
          invalidHex: 'Hex no valido',
          createPending: 'Creando',
          nameTaken: (name) => `Ya existe ${name}`,
          createError: (name) => `Fallo ${name}`,
        }}
      />
    );
    const dialog = await openDialog();
    const field = within(dialog).getByRole('textbox', { name: 'Color propio' });
    expect(field.getAttribute('placeholder')).toBe('por ejemplo 3b82f6');
    expect(within(dialog).getByText('Tres o seis cifras')).toBeTruthy();
    fireEvent.change(nameField(dialog), { target: { value: 'bug' } });
    submit(dialog);
    expect((await within(dialog).findByRole('alert')).textContent).toBe('Ya existe bug');
    fireEvent.change(nameField(dialog), { target: { value: 'Nuevo' } });
    fireEvent.change(field, { target: { value: 'zz' } });
    submit(dialog);
    expect(await within(dialog).findByText('Hex no valido')).toBeTruthy();
    fireEvent.change(field, { target: { value: '' } });
    submit(dialog);
    expect(await within(dialog).findByText('Fallo Nuevo')).toBeTruthy();
    fail = false;
    let finish: () => void = () => {};
    onCreate.mockImplementationOnce(
      (draft) =>
        new Promise<Label>((resolve) => {
          finish = () => resolve(created(draft));
        }) as never
    );
    submit(dialog);
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Creando' })).toBeTruthy()
    );
    await act(async () => finish());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens from useLabelPicker().createDialog and reports onOpenChange', async () => {
    const onOpenChange = vi.fn();
    function Opener() {
      const { createDialog } = api.useLabelPicker();
      return (
        <button type="button" onClick={() => createDialog.openDialog('Prefilled')}>
          Open it
        </button>
      );
    }
    render(
      <api.LabelPickerRoot options={labels} onCreate={created}>
        <Opener />
        <api.LabelPickerCreateDialog onOpenChange={onOpenChange} />
      </api.LabelPickerRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open it' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create label' });
    expect(nameField(dialog)).toHaveProperty('value', 'Prefilled');
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(false));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // Once per change: React Aria's hidden collection copy must not report a second time.
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('LabelColorPicker %s', (_name, api) => {
  function Harness({ onChange }: { onChange: (color: LabelColor) => void }) {
    const [color, setColor] = useState<LabelColor>({ token: 'chart-2' });
    return (
      <api.LabelColorPicker
        value={color}
        onValueChange={(next) => {
          setColor(next);
          onChange(next);
        }}
      >
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
  }

  it('is a named radio group where the checked swatch is also shown as text', () => {
    render(<Harness onChange={() => {}} />);
    const group = screen.getByRole('radiogroup', { name: 'Color' });
    expect(within(group).getAllByRole('radio')).toHaveLength(7);
    expect(within(group).getAllByRole('radio', { checked: true })).toHaveLength(1);
    expect(isChecked(screen.getByRole('radio', { name: 'Color 2' }))).toBe(true);
    // The name is visible text, so the choice does not depend on seeing the color.
    expect(screen.getByText('Color 2')).toBeTruthy();
  });

  it('takes its strings and its palette as props outside a root', () => {
    render(
      <api.LabelColorPicker
        defaultValue={{ token: 'mine-2' }}
        labels={{
          colorLabel: 'Tono',
          colorName: (entry) => `Tinte ${entry.token}`,
          customColorLabel: 'Hex propio',
          customColorPlaceholder: 'ej 3b82f6',
        }}
        palette={[
          { token: 'mine-1', name: 'One', color: 'red', foreground: 'white' },
          { token: 'mine-2', name: 'Two', color: 'blue', foreground: 'white' },
        ]}
      >
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    const group = screen.getByRole('radiogroup', { name: 'Tono' });
    expect(within(group).getAllByRole('radio')).toHaveLength(2);
    expect(isChecked(screen.getByRole('radio', { name: 'Tinte mine-2' }))).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Hex propio' }).getAttribute('placeholder')).toBe(
      'ej 3b82f6'
    );
  });

  it('reports the token of the swatch that was picked', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Color 5' }));
    expect(onChange).toHaveBeenLastCalledWith({ token: 'chart-5' });
    expect(isChecked(screen.getByRole('radio', { name: 'Color 5' }))).toBe(true);
  });

  it('accepts a custom hex, unchecks the swatches and explains an invalid hex', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Custom color' });
    fireEvent.change(field, { target: { value: '#0A0' } });
    expect(onChange).toHaveBeenLastCalledWith({ hex: '#00aa00' });
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    fireEvent.change(field, { target: { value: '#zz' } });
    expect(field.getAttribute('aria-invalid')).toBeNull();
    fireEvent.blur(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Enter three or six hex digits, for example 3b82f6');
    expect(field.getAttribute('aria-describedby')).toBe(message.id);
    // The last valid color is kept until a valid one is typed.
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('radio', { name: 'Color 1' }));
    expect(field).toHaveProperty('value', '');
  });

  it('renders and offers no swatch for an empty palette, on the server too', () => {
    const element = (
      <api.LabelColorPicker palette={[]} value={{ hex: '#112233' }}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    expect(renderToStaticMarkup(element)).toContain('#112233');
    render(element);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.getByRole('textbox', { name: 'Custom color' })).toHaveProperty(
      'value',
      '#112233'
    );
  });

  it('survives an empty palette without a value and picks a token again from the custom field', () => {
    const onChange = vi.fn();
    expect(() =>
      renderToStaticMarkup(<api.LabelColorPicker palette={[]} defaultValue={{ hex: '#112233' }} />)
    ).not.toThrow();
    render(
      <api.LabelColorPicker palette={[]} onValueChange={onChange}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    const field = screen.getByRole('textbox', { name: 'Custom color' });
    fireEvent.change(field, { target: { value: '#abc' } });
    fireEvent.change(field, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith({ token: 'chart-1' });
  });

  it('follows an external value change in the hex field', () => {
    const { rerender } = render(
      <api.LabelColorPicker value={{ hex: '#112233' }}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    const field = screen.getByRole('textbox', { name: 'Custom color' });
    expect(field).toHaveProperty('value', '#112233');
    rerender(
      <api.LabelColorPicker value={{ hex: '#abcdef' }}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    expect(field).toHaveProperty('value', '#abcdef');
    rerender(
      <api.LabelColorPicker value={{ token: 'chart-3' }}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    expect(field).toHaveProperty('value', '');
    expect(isChecked(screen.getByRole('radio', { name: 'Color 3' }))).toBe(true);
  });

  it('keeps the swatch checked when the parent declines a hex edit', () => {
    const onChange = vi.fn();
    render(
      <api.LabelColorPicker value={{ token: 'chart-2' }} onValueChange={onChange}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Custom color' }), {
      target: { value: '#0a0' },
    });
    expect(onChange).toHaveBeenLastCalledWith({ hex: '#00aa00' });
    expect(isChecked(screen.getByRole('radio', { name: 'Color 2' }))).toBe(true);
  });

  it('discards an invalid hex draft when the checked swatch is clicked again', () => {
    render(<Harness onChange={() => {}} />);
    const field = screen.getByRole('textbox', { name: 'Custom color' });
    fireEvent.change(field, { target: { value: 'zz' } });
    fireEvent.blur(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: 'Color 2' }));
    expect(field).toHaveProperty('value', '');
    expect(field.getAttribute('aria-invalid')).toBeNull();
    expect(isChecked(screen.getByRole('radio', { name: 'Color 2' }))).toBe(true);
  });

  it('names the committed color, not a declined draft', () => {
    render(
      <api.LabelColorPicker value={{ hex: '#112233' }} onValueChange={() => {}}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Custom color' }), {
      target: { value: '#abcdef' },
    });
    expect(screen.getByText('#112233')).toBeTruthy();
    expect(screen.queryByText('#abcdef')).toBeNull();
  });

  it('does not keep one invalid draft for a different invalid color', () => {
    const picker = (hex: string) => (
      <api.LabelColorPicker value={{ hex }}>
        <api.LabelColorCustom />
      </api.LabelColorPicker>
    );
    const { rerender } = render(picker('zz2'));
    const field = screen.getByRole('textbox', { name: 'Custom color' });
    fireEvent.change(field, { target: { value: 'zz1' } });
    expect(field).toHaveProperty('value', 'zz1');
    rerender(picker('zz3'));
    expect(field).toHaveProperty('value', 'zz3');
  });

  it('goes back to a swatch chosen from outside when the hex is cleared', () => {
    const onChange = vi.fn();
    function Outside() {
      const [color, setColor] = useState<LabelColor>({ token: 'chart-1' });
      return (
        <>
          <button type="button" onClick={() => setColor({ token: 'chart-3' })}>
            Outside
          </button>
          <api.LabelColorPicker
            value={color}
            onValueChange={(next) => {
              setColor(next);
              onChange(next);
            }}
          >
            <api.LabelColorCustom />
          </api.LabelColorPicker>
        </>
      );
    }
    render(<Outside />);
    fireEvent.click(screen.getByRole('button', { name: 'Outside' }));
    const field = screen.getByRole('textbox', { name: 'Custom color' });
    fireEvent.change(field, { target: { value: '#abc' } });
    fireEvent.change(field, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith({ token: 'chart-3' });
  });
});
