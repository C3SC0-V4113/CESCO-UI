import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { Field, FieldLabel } from '@/components/ui/field';
import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';
import { useMultiSelect } from '@/registry/shared/components/multi-select';

import type * as React from 'react';

const options = [
  { value: 'apple', label: 'Apple', group: 'Fruit' },
  { value: 'pear', label: 'Pear', group: 'Fruit', disabled: true },
  { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
];
const flatOptions = options.map((option) => ({
  value: option.value,
  label: option.label,
  ...(option.disabled ? { disabled: true } : {}),
}));

function search(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') {
    fireEvent.change(input, { target: { value } });
  } else {
    fireEvent.input(input, { target: { value }, inputType: 'insertText' });
  }
}

function focus(input: HTMLElement) {
  act(() => (input as HTMLInputElement).focus());
}

function SetSelection({ next }: { next: readonly string[] }) {
  const { setValue } = useMultiSelect();
  return (
    <button type="button" onClick={() => setValue([...next])}>
      Set selection
    </button>
  );
}

const mixedOptions: { value: string | number; label: string }[] = [
  { value: '1', label: 'Text one' },
  { value: 1, label: 'Number one' },
];
const mixedDefault: (string | number)[] = ['1'];

function Rerenderable({ render: renderForm }: { render: () => React.ReactNode }) {
  const [count, setCount] = useState(0);
  return (
    <>
      {renderForm()}
      <button type="button" onClick={() => setCount(count + 1)}>
        Count {count}
      </button>
    </>
  );
}

function SetValues({ next }: { next: readonly (string | number)[] }) {
  const { setValue } = useMultiSelect();
  return (
    <button type="button" onClick={() => setValue([...next])}>
      Set values
    </button>
  );
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('MultiSelect %s', (baseName, api) => {
  it('preserves the field label as the trigger name', () => {
    render(
      <Field>
        <FieldLabel htmlFor="teams-trigger">Teams</FieldLabel>
        <api.MultiSelectRoot
          options={flatOptions}
          defaultValue={['apple', 'carrot']}
          presentation="trigger"
        >
          <api.MultiSelectTrigger id="teams-trigger">
            <api.MultiSelectValue />
          </api.MultiSelectTrigger>
        </api.MultiSelectRoot>
      </Field>
    );
    expect(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', { name: /Teams/ })
    ).toBeTruthy();
  });

  it('keeps the field label as the name and exposes the custom summary as the value', () => {
    render(
      <Field>
        <FieldLabel htmlFor="teams-custom-trigger">Teams</FieldLabel>
        <api.MultiSelectRoot
          options={flatOptions}
          defaultValue={['apple', 'carrot']}
          presentation="trigger"
        >
          <api.MultiSelectTrigger id="teams-custom-trigger">
            <api.MultiSelectValue>{() => <svg aria-hidden="true" />}</api.MultiSelectValue>
          </api.MultiSelectTrigger>
        </api.MultiSelectRoot>
      </Field>
    );
    const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
      name: /Teams/,
    });
    expect(trigger.textContent).toContain('Apple, Carrot');
  });

  it('exposes the default summary as the trigger value', () => {
    render(
      <api.MultiSelectRoot
        options={flatOptions}
        defaultValue={['apple', 'carrot']}
        presentation="trigger"
      >
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
      </api.MultiSelectRoot>
    );
    const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
      name: /Food/,
    });
    expect(trigger.textContent).toContain('2 selected');
    expect(trigger.textContent).not.toContain('Apple, Carrot');
  });

  it('respects an explicit trigger label', () => {
    render(
      <api.MultiSelectRoot
        options={flatOptions}
        defaultValue={['apple', 'carrot']}
        presentation="trigger"
      >
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue>{() => <svg aria-hidden="true" />}</api.MultiSelectValue>
        </api.MultiSelectTrigger>
      </api.MultiSelectRoot>
    );
    expect(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', { name: /Food/ })
    ).toBeTruthy();
  });

  it('exposes selected labels as the value when custom content is only decorative', () => {
    render(
      <api.MultiSelectRoot
        options={flatOptions}
        defaultValue={['apple', 'carrot']}
        presentation="trigger"
      >
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue>{() => <svg aria-hidden="true" />}</api.MultiSelectValue>
        </api.MultiSelectTrigger>
      </api.MultiSelectRoot>
    );
    const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
      name: /Food/,
    });
    expect(trigger.textContent).toContain('Apple, Carrot');
  });

  it('renders custom chip content and retains the label for removal', () => {
    render(
      <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']}>
        <api.MultiSelectChips>
          <api.MultiSelectChipList>
            {(option) => <span>Icon for {option.label}</span>}
          </api.MultiSelectChipList>
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
      </api.MultiSelectRoot>
    );
    expect(screen.getByText('Icon for Apple')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple' }));
    expect(screen.queryByText('Icon for Apple')).toBeNull();
  });

  it('renders custom content in the trigger and selected list', () => {
    render(
      <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} presentation="trigger">
        <api.MultiSelectTrigger>
          <api.MultiSelectValue>
            {(option) => <span>Trigger icon {option.label}</span>}
          </api.MultiSelectValue>
        </api.MultiSelectTrigger>
        <api.MultiSelectSelectedList>
          {(option) => <span>List icon {option.label}</span>}
        </api.MultiSelectSelectedList>
      </api.MultiSelectRoot>
    );
    expect(screen.getByText('Trigger icon Apple')).toBeTruthy();
    expect(screen.getByText('List icon Apple')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
  });

  it('remembers option labels when a controlled selection outlives its options', async () => {
    const Harness = () => {
      const [value, setValue] = useState<string[]>([]);
      const [availableOptions, setAvailableOptions] = useState([{ value: 'a', label: 'Apple' }]);
      return (
        <>
          <api.MultiSelectRoot options={availableOptions} value={value} onValueChange={setValue}>
            <api.MultiSelectChips>
              <api.MultiSelectChipList />
              <api.MultiSelectInput aria-label="Food" />
            </api.MultiSelectChips>
          </api.MultiSelectRoot>
          <button type="button" onClick={() => setValue(['a'])}>
            Parent selects Apple
          </button>
          <button type="button" onClick={() => setAvailableOptions([])}>
            Drop Apple option
          </button>
        </>
      );
    };
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Parent selects Apple' }));
    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Drop Apple option' }));
    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
  });

  it('remembers a label when the option disappears in the next synchronous commit', () => {
    const controlledView = (value: string[], availableOptions: typeof flatOptions) => (
      <api.MultiSelectRoot options={availableOptions} value={value} onValueChange={vi.fn()}>
        <api.MultiSelectChips>
          <api.MultiSelectChipList />
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
      </api.MultiSelectRoot>
    );
    const appleOption = [{ value: 'a', label: 'Apple' }];
    const view = render(controlledView([], appleOption));

    view.rerender(controlledView(['a'], appleOption));
    view.rerender(controlledView(['a'], []));

    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
  });

  it('uses raw selected values as labels until matching options are loaded', () => {
    render(
      <api.MultiSelectRoot options={[]} defaultValue={['saved']}>
        <api.MultiSelectChips>
          <api.MultiSelectChipList />
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
      </api.MultiSelectRoot>
    );
    expect(screen.getByRole('button', { name: 'Remove saved' })).toBeTruthy();
    expect(screen.getByText('saved')).toBeTruthy();
  });

  it('preserves saved values that are not present in the loaded options', () => {
    const onValueChange = vi.fn();
    const view = render(
      <form data-testid="form">
        <api.MultiSelect
          options={[]}
          defaultValue={['saved']}
          name="food"
          onValueChange={onValueChange}
          aria-label="Food"
        />
      </form>
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    fireEvent.keyDown(input, { key: 'Tab' });
    fireEvent.blur(input);
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'saved',
    ]);
    expect(onValueChange).not.toHaveBeenCalledWith([]);
    view.unmount();

    const controlledOnValueChange = vi.fn();
    render(
      <form data-testid="form">
        <api.MultiSelect
          options={[]}
          value={['saved']}
          onValueChange={controlledOnValueChange}
          name="food"
          aria-label="Food"
        />
      </form>
    );
    const controlledInput = screen.getByRole('combobox', { name: 'Food' });
    focus(controlledInput);
    fireEvent.keyDown(controlledInput, { key: 'Tab' });
    fireEvent.blur(controlledInput);
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'saved',
    ]);
    expect(controlledOnValueChange).not.toHaveBeenCalledWith([]);
  });

  it('deduplicates unavailable selections before enforcing maxSelected', () => {
    const select = (availableOptions: typeof flatOptions, next: readonly string[]) => (
      <form data-testid="form">
        <api.MultiSelectRoot
          options={availableOptions}
          name="food"
          maxSelected={2}
          defaultValue={[]}
        >
          <SetSelection next={next} />
        </api.MultiSelectRoot>
      </form>
    );
    const initialOptions = [
      { value: 'a', label: 'Apple' },
      { value: 'b', label: 'Banana' },
    ];
    const view = render(select(initialOptions, ['a']));
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    view.rerender(select([{ value: 'b', label: 'Banana' }], ['a', 'b', 'a']));
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'a',
      'b',
    ]);
  });

  it('supports controlled selection', async () => {
    const onValueChange = vi.fn();
    render(
      <api.MultiSelect
        options={flatOptions}
        value={[]}
        onValueChange={onValueChange}
        aria-label="Food"
      />
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    search(baseName, input, 'Apple');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    expect(onValueChange).toHaveBeenCalledWith(['apple']);
    expect(screen.queryByRole('button', { name: 'Remove Apple' })).toBeNull();
  });

  it('does not emit a selection change when blur leaves the value unchanged', () => {
    const onValueChange = vi.fn();
    render(
      <api.MultiSelect
        options={flatOptions}
        defaultValue={['apple']}
        onValueChange={onValueChange}
        aria-label="Food"
      />
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    act(() => (input as HTMLInputElement).blur());

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('supports uncontrolled selection', async () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <api.MultiSelect
          options={flatOptions}
          name="food"
          aria-label="Food"
          onValueChange={onValueChange}
        />
      </form>
    );
    const uncontrolledInput = screen.getByRole('combobox', { name: 'Food' });
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([]);
    focus(uncontrolledInput);
    search(baseName, uncontrolledInput, 'Apple');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['apple']));
    expect(
      screen.getByRole('button', { name: 'Remove Apple', hidden: true }).getAttribute('data-slot')
    ).toBe('combobox-chip-remove');
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'apple',
    ]);
  });

  it('selects with ArrowDown and Enter and removes the last chip with Backspace', async () => {
    const onValueChange = vi.fn();
    render(
      <api.MultiSelect options={flatOptions} aria-label="Food" onValueChange={onValueChange} />
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    search(baseName, input, 'Apple');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith(['apple']);

    search(baseName, input, '');
    fireEvent.keyDown(input, { key: 'Backspace' });
    await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith([]));
  });

  it('filters options and renders an overridable empty state', async () => {
    render(
      <api.MultiSelect
        options={flatOptions}
        aria-label="Food"
        labels={{ empty: 'Nothing matched' }}
      />
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    search(baseName, input, 'App');
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'Carrot' })).toBeNull();

    search(baseName, input, 'xyz');
    expect(await screen.findByText('Nothing matched')).toBeTruthy();
  });

  it('renders groups and keeps disabled options unavailable', async () => {
    render(
      <api.MultiSelectRoot options={options} presentation="trigger">
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectSearch aria-label="Search food" />
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    fireEvent.click(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
        name: baseName === 'aria' ? /Food/ : 'Food',
      })
    );
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeTruthy();
    expect(screen.getByText('Fruit')).toBeTruthy();
    expect(screen.getByText('Vegetables')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Pear' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps group collection keys separate from option keys', async () => {
    const collisionOptions = [
      { value: 'g', label: 'Group key option', group: 'g' },
      { value: 'g-2', label: 'Second option', group: 'g' },
    ];
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <api.MultiSelectRoot options={collisionOptions} presentation="trigger">
          <api.MultiSelectTrigger aria-label="Food">
            <api.MultiSelectValue />
          </api.MultiSelectTrigger>
          <api.MultiSelectContent>
            <api.MultiSelectSearch aria-label="Search food" />
            <api.MultiSelectList>
              {(option) => <api.MultiSelectItem key={option.value} option={option} />}
            </api.MultiSelectList>
          </api.MultiSelectContent>
        </api.MultiSelectRoot>
      );
      fireEvent.click(
        screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
          name: baseName === 'aria' ? /Food/ : 'Food',
        })
      );
      expect(await screen.findByRole('option', { name: 'Group key option' })).toBeTruthy();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('keeps numeric and string option ids distinct in the chip list', () => {
    const typedOptions = [
      { value: 1, label: 'Numeric one' },
      { value: '1', label: 'String one' },
    ];
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <api.MultiSelectRoot<string | number> options={typedOptions} defaultValue={[1, '1']}>
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      );
      expect(screen.getByText('Numeric one')).toBeTruthy();
      expect(screen.getByText('String one')).toBeTruthy();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('blocks selection above maxSelected', async () => {
    const onValueChange = vi.fn();
    render(
      <api.MultiSelectRoot
        options={options}
        defaultValue={['apple']}
        maxSelected={1}
        presentation="trigger"
        onValueChange={onValueChange}
      >
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectSearch aria-label="Search food" />
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    fireEvent.click(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
        name: baseName === 'aria' ? /Food/ : 'Food',
      })
    );
    const carrot = await screen.findByRole('option', { name: 'Carrot' });
    expect(
      carrot.getAttribute('aria-disabled') === 'true' ||
        carrot.hasAttribute('data-disabled') ||
        carrot.hasAttribute('disabled')
    ).toBe(true);
    fireEvent.click(carrot);
    expect(screen.getByText('1 selected')).toBeTruthy();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disables the trigger and prevents opening when the root is disabled', () => {
    render(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger" disabled>
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );

    const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
      name: baseName === 'aria' ? /Food/ : 'Food',
    });
    expect(trigger.hasAttribute('disabled')).toBe(true);
    fireEvent.click(trigger);
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('allows Select keyboard behavior after an unprevented custom key handler', async () => {
    const onKeyDown = vi.fn();
    render(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger">
        <api.MultiSelectTrigger aria-label="Food" onKeyDown={onKeyDown}>
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );

    fireEvent.keyDown(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
        name: baseName === 'aria' ? /Food/ : 'Food',
      }),
      { key: 'ArrowDown' }
    );
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeTruthy();
  });

  it('keeps trigger aria-labelledby references valid when a custom id is supplied', () => {
    render(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger">
        <api.MultiSelectTrigger id="food-trigger" data-testid="food-trigger">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent />
      </api.MultiSelectRoot>
    );

    const trigger = screen.getByTestId('food-trigger');
    expect(trigger.id).toBe('food-trigger');
    const labelledBy = trigger.getAttribute('aria-labelledby');
    const labelReferences = labelledBy?.split(/\s+/) ?? [];
    const valueId = screen.getByText('Select options').id;
    expect(labelReferences).toEqual(baseName === 'aria' ? [valueId, trigger.id] : []);
  });

  it('clears selection without opening the popup and keeps its own accessible identity', () => {
    render(
      <api.MultiSelectRoot
        options={flatOptions}
        defaultValue={['apple']}
        presentation="trigger"
        labels={{ clear: 'Clear all' }}
      >
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectClear />
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );

    const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
      name: baseName === 'aria' ? /Food/ : 'Food',
    });
    const clear = screen.getByRole('button', { name: 'Clear all' });
    expect(clear.id).not.toBe(trigger.id);
    fireEvent.click(clear);
    expect(screen.getByText('Select options')).toBeTruthy();
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('shows +N overflow and removes a selected item with its accessible button', async () => {
    render(
      <api.MultiSelectRoot
        options={options}
        defaultValue={['apple', 'carrot']}
        labels={{ overflow: (count) => `${count} more selected` }}
      >
        <api.MultiSelectChips>
          <api.MultiSelectChipList max={1} />
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    expect(screen.getByText('1 more selected')).toBeTruthy();
    const removeButton = screen.getByRole('button', { name: 'Remove Apple' });
    expect(removeButton.getAttribute('data-slot')).toBe('combobox-chip-remove');
    fireEvent.click(removeButton);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove Apple' })).toBeNull());
  });

  it('honors overridable labels and exposes a multi-select listbox in trigger mode', async () => {
    render(
      <api.MultiSelectRoot
        options={options}
        presentation="trigger"
        labels={{ placeholder: 'Pick food', selectedCount: (count) => `${count} chosen` }}
      >
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectSearch aria-label="Search food" />
          <api.MultiSelectEmpty />
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    fireEvent.click(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
        name: baseName === 'aria' ? /Food/ : 'Food',
      })
    );
    const list = await screen.findByRole('listbox');
    expect(list.getAttribute('aria-multiselectable')).toBe('true');
    const search = screen.getByRole(baseName === 'aria' ? 'searchbox' : 'combobox', {
      name: 'Search food',
    });
    expect(search).toBeTruthy();
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    expect(await screen.findByText('1 chosen')).toBeTruthy();
  });

  it('serializes selected values in FormData and honors disabled state', () => {
    const view = render(
      <form data-testid="form">
        <api.MultiSelectRoot options={options} defaultValue={['apple', 'carrot']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'apple',
      'carrot',
    ]);
    view.unmount();
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={options}
          defaultValue={['apple', 'carrot']}
          name="food"
          disabled
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([]);
    expect(screen.getByRole('combobox', { name: 'Food' }).getAttribute('disabled')).not.toBeNull();
  });

  it('keeps the selection when Escape closes the popup and is pressed again', () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={flatOptions}
          defaultValue={['apple', 'carrot']}
          onValueChange={onValueChange}
          name="food"
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <api.MultiSelectContent>
            <api.MultiSelectList>
              {(option) => <api.MultiSelectItem key={option.value} option={option} />}
            </api.MultiSelectList>
          </api.MultiSelectContent>
        </api.MultiSelectRoot>
      </form>
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.keyDown(input, { key: 'Escape' });

    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove Carrot' })).toBeTruthy();
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'apple',
      'carrot',
    ]);
    expect(onValueChange).not.toHaveBeenCalledWith([]);
  });

  it('restores defaultValue in form data synchronously on native reset', () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple', 'carrot']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['pear']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    expect(new FormData(form).getAll('food')).toEqual(['pear']);

    form.reset();

    expect(new FormData(form).getAll('food')).toEqual(['apple', 'carrot']);
  });

  it('keeps defaultValue in form data when a commit lands before the reset restore', () => {
    render(
      <Rerenderable
        render={() => (
          <form data-testid="form">
            <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
              <api.MultiSelectChips>
                <api.MultiSelectChipList />
                <api.MultiSelectInput aria-label="Food" />
              </api.MultiSelectChips>
              <SetSelection next={['carrot']} />
            </api.MultiSelectRoot>
          </form>
        )}
      />
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    expect(new FormData(form).getAll('food')).toEqual(['carrot']);

    form.reset();
    fireEvent.click(screen.getByRole('button', { name: 'Count 0' }));

    expect(new FormData(form).getAll('food')).toEqual(['apple']);
  });

  it('keeps the visible selection in form data when the reset is prevented', async () => {
    render(
      <Rerenderable
        render={() => (
          <form data-testid="form" onReset={(event) => event.preventDefault()}>
            <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
              <api.MultiSelectChips>
                <api.MultiSelectChipList />
                <api.MultiSelectInput aria-label="Food" />
              </api.MultiSelectChips>
              <SetSelection next={['carrot']} />
            </api.MultiSelectRoot>
          </form>
        )}
      />
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));

    form.reset();
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Count 0' }));

    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
  });

  it('keeps the visible selection when an unrelated commit follows a prevented reset', () => {
    render(
      <Rerenderable
        render={() => (
          <form data-testid="form" onReset={(event) => event.preventDefault()}>
            <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
              <api.MultiSelectChips>
                <api.MultiSelectChipList />
                <api.MultiSelectInput aria-label="Food" />
              </api.MultiSelectChips>
              <SetSelection next={['carrot']} />
            </api.MultiSelectRoot>
          </form>
        )}
      />
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));

    form.reset();
    fireEvent.click(screen.getByRole('button', { name: 'Count 0' }));

    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
  });

  it('reads defaults between a cancelled and a successful reset in the same turn', async () => {
    let cancel = true;
    render(
      <form
        data-testid="form"
        onReset={(event) => {
          if (cancel) event.preventDefault();
          cancel = false;
        }}
      >
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));

    form.reset();
    form.reset();

    expect(new FormData(form).getAll('food')).toEqual(['apple']);
    await act(async () => {
      await Promise.resolve();
    });
    expect(new FormData(form).getAll('food')).toEqual(['apple']);
  });

  it('notifies a controlled owner of the reset before a selection made right after it', async () => {
    const onValueChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<string[]>(['pear']);
      return (
        <form data-testid="form">
          <api.MultiSelectRoot
            options={flatOptions}
            value={value}
            defaultValue={['apple']}
            name="food"
            onValueChange={(next) => {
              onValueChange(next);
              setValue(next);
            }}
          >
            <api.MultiSelectChips>
              <api.MultiSelectChipList />
              <api.MultiSelectInput aria-label="Food" />
            </api.MultiSelectChips>
            <SetSelection next={['carrot']} />
          </api.MultiSelectRoot>
        </form>
      );
    }
    render(<Controlled />);
    const form = screen.getByTestId('form') as HTMLFormElement;

    form.reset();
    queueMicrotask(() => fireEvent.click(screen.getByRole('button', { name: 'Set selection' })));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onValueChange.mock.calls).toEqual([[['apple']], [['carrot']]]);
  });

  it('follows the selection after a reset with NaN and Infinity defaults', async () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={[
            { value: NaN, label: 'Not a number' },
            { value: Infinity, label: 'Infinity' },
            { value: 2, label: 'Two' },
          ]}
          defaultValue={[NaN, Infinity]}
          name="num"
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Numbers" />
          </api.MultiSelectChips>
          <SetValues next={[2]} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set values' }));
    form.reset();
    await act(async () => {
      await Promise.resolve();
    });
    expect(new FormData(form).getAll('num')).toEqual(['NaN', 'Infinity']);

    fireEvent.click(screen.getByRole('button', { name: 'Set values' }));

    expect(new FormData(form).getAll('num')).toEqual(['2']);
  });

  it('keeps a selection committed while a prevented reset is pending', async () => {
    const preventReset = (event: Event) => {
      event.preventDefault();
      fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    };
    render(
      <form data-testid="form">
        <api.MultiSelectRoot options={flatOptions} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    window.addEventListener('reset', preventReset, { once: true });

    form.reset();
    await act(async () => {
      await Promise.resolve();
    });

    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
  });

  it('does not stay pending when a later capture listener cancels the reset', async () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    form.addEventListener(
      'reset',
      (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true, once: true }
    );

    form.reset();
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));

    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
  });

  it('keeps defaultValue order in form data when a reset overlaps the selection', () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={flatOptions}
          defaultValue={['apple', 'carrot', 'pear']}
          name="food"
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot', 'pear']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    expect(new FormData(form).getAll('food')).toEqual(['carrot', 'pear']);

    form.reset();

    expect(new FormData(form).getAll('food')).toEqual(['apple', 'carrot', 'pear']);
  });

  it('does not mix the string "1" with the number 1 in form data', async () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot options={mixedOptions} defaultValue={mixedDefault} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetValues next={[1]} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set values' }));
    expect(new FormData(form).getAll('food')).toEqual(['1']);

    form.reset();

    expect(new FormData(form).getAll('food')).toEqual(['1']);
    await act(async () => {
      await Promise.resolve();
    });
    expect(new FormData(form).getAll('food')).toEqual(['1']);
    expect(screen.getByRole('button', { name: 'Remove Text one' })).toBeTruthy();
  });

  it('submits non-finite number values after rendering', () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={[{ value: 2, label: 'Two' }]}
          value={[Infinity, NaN, 2]}
          name="num"
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Numbers" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );

    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('num')).toEqual([
      'Infinity',
      'NaN',
      '2',
    ]);
  });

  it('submits the visible selection when name is added after a selection change', () => {
    const tree = (name?: string) => (
      <form data-testid="form">
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name={name}>
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot']} />
        </api.MultiSelectRoot>
      </form>
    );
    const view = render(tree());
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));

    view.rerender(tree('food'));

    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'carrot',
    ]);
  });

  it('restores defaultValue when an onReset handler stops propagation', async () => {
    render(
      <form data-testid="form" onReset={(event) => event.stopPropagation()}>
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple' }));
    expect(new FormData(form).getAll('food')).toEqual([]);

    fireEvent.reset(form);
    await act(async () => {
      await Promise.resolve();
    });

    expect(new FormData(form).getAll('food')).toEqual(['apple']);
    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
  });

  it('does not restore defaultValue when the form reset is prevented', async () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form" onReset={(event) => event.preventDefault()}>
        <api.MultiSelectRoot
          options={flatOptions}
          defaultValue={['apple']}
          name="food"
          onValueChange={onValueChange}
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
    onValueChange.mockClear();

    form.reset();
    await act(async () => {
      await Promise.resolve();
    });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
  });

  it('keeps the current value when a window reset listener prevents the reset', async () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          <SetSelection next={['carrot']} />
        </api.MultiSelectRoot>
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    fireEvent.click(screen.getByRole('button', { name: 'Set selection' }));
    expect(new FormData(form).getAll('food')).toEqual(['carrot']);

    const preventReset = (event: Event) => event.preventDefault();
    window.addEventListener('reset', preventReset, { once: true });
    fireEvent.reset(form);
    await act(async () => {
      await Promise.resolve();
    });

    expect(new FormData(form).getAll('food')).toEqual(['carrot']);
  });

  it('restores every multi-select in the reset form without changing another form', async () => {
    render(
      <>
        <form data-testid="first-form">
          <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} name="first">
            <api.MultiSelectChips>
              <api.MultiSelectChipList />
              <api.MultiSelectInput aria-label="First" />
            </api.MultiSelectChips>
            <SetSelection next={['pear']} />
          </api.MultiSelectRoot>
          <api.MultiSelectRoot options={flatOptions} defaultValue={['carrot']} name="second">
            <api.MultiSelectChips>
              <api.MultiSelectChipList />
              <api.MultiSelectInput aria-label="Second" />
            </api.MultiSelectChips>
            <SetSelection next={['apple']} />
          </api.MultiSelectRoot>
        </form>
        <form data-testid="other-form">
          <api.MultiSelectRoot options={flatOptions} defaultValue={['pear']} name="other">
            <api.MultiSelectChips>
              <api.MultiSelectChipList />
              <api.MultiSelectInput aria-label="Other" />
            </api.MultiSelectChips>
            <SetSelection next={['carrot']} />
          </api.MultiSelectRoot>
        </form>
      </>
    );
    const firstForm = screen.getByTestId('first-form') as HTMLFormElement;
    const otherForm = screen.getByTestId('other-form') as HTMLFormElement;
    fireEvent.click(screen.getAllByRole('button', { name: 'Set selection' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Set selection' })[1]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Set selection' })[2]);
    expect(new FormData(firstForm).getAll('first')).toEqual(['pear']);
    expect(new FormData(firstForm).getAll('second')).toEqual(['apple']);
    expect(new FormData(otherForm).getAll('other')).toEqual(['carrot']);

    fireEvent.reset(firstForm);
    await act(async () => {
      await Promise.resolve();
    });

    expect(new FormData(firstForm).getAll('first')).toEqual(['apple']);
    expect(new FormData(firstForm).getAll('second')).toEqual(['carrot']);
    expect(new FormData(otherForm).getAll('other')).toEqual(['carrot']);
  });

  it('notifies the owner of a controlled form reset with defaultValue', async () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={flatOptions}
          value={['carrot']}
          defaultValue={['apple']}
          onValueChange={onValueChange}
          name="food"
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );

    fireEvent.reset(screen.getByTestId('form'));
    await act(async () => {
      await Promise.resolve();
    });

    expect(onValueChange).toHaveBeenCalledWith(['apple']);
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'carrot',
    ]);
  });

  it('does not restore a controlled value after unmounting before the reset microtask', async () => {
    const onValueChange = vi.fn();
    const view = render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={flatOptions}
          value={['carrot']}
          defaultValue={['apple']}
          onValueChange={onValueChange}
          name="food"
        >
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );

    (screen.getByTestId('form') as HTMLFormElement).reset();
    view.unmount();
    await act(async () => {
      await Promise.resolve();
    });

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('removes the last selected value with Backspace when its chip is hidden', () => {
    render(
      <form data-testid="form">
        <api.MultiSelectRoot options={flatOptions} defaultValue={['apple', 'carrot']} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList max={1} />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
        </api.MultiSelectRoot>
      </form>
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    fireEvent.keyDown(input, { key: 'Backspace' });

    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'apple',
    ]);
  });

  it('keeps a selected chip removable when async results omit its option', () => {
    const renderSelect = (availableOptions: typeof flatOptions, showOptions = true) => (
      <form data-testid="form">
        <api.MultiSelectRoot options={availableOptions} name="food">
          <api.MultiSelectChips>
            <api.MultiSelectChipList />
            <api.MultiSelectInput aria-label="Food" />
          </api.MultiSelectChips>
          {showOptions && (
            <api.MultiSelectContent>
              <api.MultiSelectList>
                {(option) => <api.MultiSelectItem key={option.value} option={option} />}
              </api.MultiSelectList>
            </api.MultiSelectContent>
          )}
        </api.MultiSelectRoot>
      </form>
    );
    const view = render(renderSelect(flatOptions));
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    search(baseName, input, 'Apple');
    fireEvent.click(screen.getByRole('option', { name: 'Apple' }));
    search(baseName, input, 'Carrot');
    fireEvent.keyDown(input, { key: 'Escape' });
    act(() => (input as HTMLInputElement).blur());

    view.rerender(renderSelect([{ value: 'carrot', label: 'Carrot' }], false));

    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple' }));
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([]);
  });

  it('moves focus to the next remove button, then back to the input', async () => {
    render(
      <api.MultiSelectRoot options={flatOptions} defaultValue={['apple', 'carrot']}>
        <api.MultiSelectChips>
          <api.MultiSelectChipList />
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
      </api.MultiSelectRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple' }));
    await waitFor(
      () => expect(screen.getByRole('button', { name: 'Remove Carrot' })).toHaveFocus(),
      { timeout: 100 }
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Carrot' }));
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Food' })).toHaveFocus(), {
      timeout: 100,
    });
  });

  it('moves focus to the previous remove button when removing the last chip', async () => {
    render(
      <api.MultiSelectRoot options={flatOptions} defaultValue={['apple', 'carrot']}>
        <api.MultiSelectChips>
          <api.MultiSelectChipList />
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
      </api.MultiSelectRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove Carrot' }));
    await waitFor(
      () => expect(screen.getByRole('button', { name: 'Remove Apple' })).toHaveFocus(),
      { timeout: 100 }
    );
  });

  it('returns focus to the trigger when the last selected badge is removed', async () => {
    render(
      <api.MultiSelectRoot options={flatOptions} defaultValue={['apple']} presentation="trigger">
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectSelectedList />
        <api.MultiSelectContent>
          <api.MultiSelectSearch aria-label="Search food" />
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    const trigger =
      baseName === 'aria'
        ? screen.getAllByRole('button', { name: /Food/ })[0]
        : screen.getByRole('combobox', { name: 'Food' });
    const removeButton = screen.getByRole('button', { name: 'Remove Apple' });
    expect(removeButton.id).not.toBe(trigger.id);
    fireEvent.click(removeButton);
    await waitFor(() => expect(trigger).toHaveFocus(), { timeout: 100 });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('exposes the invalid state on the trigger button', () => {
    render(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger" invalid>
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
      </api.MultiSelectRoot>
    );

    const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
      name: baseName === 'aria' ? /Food/ : 'Food',
    });
    expect(trigger.getAttribute(baseName === 'aria' ? 'data-invalid' : 'aria-invalid')).toBe(
      'true'
    );
  });

  describe.each([true, false])('invalid=%s', (invalid) => {
    it.each(['chips', 'trigger'] as const)(
      'exposes the invalid state correctly in %s mode',
      (mode) => {
        render(
          <api.MultiSelectRoot options={flatOptions} presentation={mode} invalid={invalid}>
            {mode === 'trigger' ? (
              <api.MultiSelectTrigger aria-label="Food">
                <api.MultiSelectValue />
              </api.MultiSelectTrigger>
            ) : (
              <api.MultiSelectChips>
                <api.MultiSelectInput aria-label="Food" />
              </api.MultiSelectChips>
            )}
          </api.MultiSelectRoot>
        );
        const control =
          mode === 'chips'
            ? screen.getByRole('combobox', { name: 'Food' })
            : screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', { name: /Food/ });
        const usesDataInvalid = mode === 'trigger' && baseName === 'aria';
        expect(control.getAttribute(usesDataInvalid ? 'data-invalid' : 'aria-invalid')).toBe(
          invalid ? 'true' : null
        );
        expect(control.getAttribute('aria-invalid')).toBe(
          usesDataInvalid || !invalid ? null : 'true'
        );
      }
    );
  });

  it.runIf(baseName === 'aria')('keeps caller aria-describedby on the invalid trigger', () => {
    render(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger" invalid>
        <api.MultiSelectTrigger aria-label="Food" aria-describedby="food-error">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
      </api.MultiSelectRoot>
    );
    const trigger = screen.getByRole('button', { name: /Food/ });
    expect(trigger.getAttribute('aria-describedby')).toContain('food-error');
    expect(trigger.getAttribute('aria-invalid')).toBeNull();
  });

  it.runIf(baseName === 'aria')(
    'styles the invalid trigger with data-invalid border classes',
    () => {
      render(
        <api.MultiSelectRoot options={flatOptions} presentation="trigger" invalid>
          <api.MultiSelectTrigger aria-label="Food" className="w-48">
            <api.MultiSelectValue />
          </api.MultiSelectTrigger>
        </api.MultiSelectRoot>
      );

      const trigger = screen.getByRole('button', { name: /Food/ });
      const classes = trigger.className.split(/\s+/);
      expect(classes).toEqual(
        expect.arrayContaining([
          'data-invalid:border-destructive',
          'data-invalid:ring-3',
          'data-invalid:ring-destructive/20',
          'dark:data-invalid:border-destructive/50',
          'dark:data-invalid:ring-destructive/40',
          'w-48',
        ])
      );
    }
  );

  it('forwards popup id, className, and other props in trigger mode', async () => {
    render(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger">
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent
          id="food-popup"
          className="w-64"
          data-testid="multi-select-popup"
          data-review="forwarded"
        >
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    fireEvent.click(
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', {
        name: baseName === 'aria' ? /Food/ : 'Food',
      })
    );
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeTruthy();

    const popup = screen.getByTestId('multi-select-popup');
    expect(popup).toHaveProperty('id', 'food-popup');
    expect(popup).toHaveProperty('className', expect.stringContaining('w-64'));
    expect(popup).toHaveProperty('dataset.review', 'forwarded');
  });

  it('renders the initial selection and invalid trigger in server markup', () => {
    expect(
      renderToString(
        <api.MultiSelect options={options} defaultValue={['apple']} name="food" aria-label="Food" />
      )
    ).toMatch(/name="food"[\s\S]*value="apple"[\s\S]*Apple/);
    expect(
      renderToString(
        <api.MultiSelect options={options} defaultValue={['apple']} name="food" aria-label="Food" />
      )
    ).not.toContain('undefined');

    const view = renderToString(
      <api.MultiSelectRoot options={flatOptions} presentation="trigger" invalid>
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
      </api.MultiSelectRoot>
    );
    expect(view).toContain(baseName === 'aria' ? 'data-invalid="true"' : 'aria-invalid="true"');
    const hasRacInvalidState = /<div[^>]*data-slot="select"[^>]*data-invalid="true"/.test(view);
    expect(hasRacInvalidState).toBe(baseName === 'aria');
  });
});
