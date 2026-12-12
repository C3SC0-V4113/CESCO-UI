import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

import type * as React from 'react';

const options = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
  { value: 'carrot', label: 'Carrot' },
];

function type(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') fireEvent.change(input, { target: { value } });
  else fireEvent.input(input, { target: { value }, inputType: 'insertText' });
}

function focus(input: HTMLElement) {
  act(() => (input as HTMLInputElement).focus());
}

function Controlled({
  api,
  onInputValueChange,
  shouldKeep,
}: {
  api: typeof Base | typeof Aria;
  onInputValueChange: (value: string) => void;
  shouldKeep?: boolean;
}) {
  const [text, setText] = useState('');
  return (
    <api.MultiSelect
      options={options}
      aria-label="Food"
      inputValue={text}
      keepSearchOnSelect={shouldKeep}
      onInputValueChange={(next) => {
        onInputValueChange(next);
        setText(next);
      }}
    />
  );
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('MultiSelect %s search text after selecting', (baseName, api) => {
  const setup = (extra: Partial<React.ComponentProps<typeof api.MultiSelect>> = {}) => {
    render(<api.MultiSelect options={options} aria-label="Food" {...extra} />);
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    focus(input);
    return input;
  };

  it('clears the text, keeps focus and shows every option on reopening', async () => {
    const input = setup();
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(input.value).toBe(''));
    expect(input.matches(':focus')).toBe(true);
    expect(input.getAttribute('aria-expanded')).toBe(baseName === 'aria' ? 'true' : 'false');
    if (baseName !== 'aria') {
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findByRole('listbox');
    }
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Apple',
      'Pear',
      'Carrot',
    ]);
  });

  it('clears the text when deselecting from the list too', async () => {
    const input = setup({ defaultValue: ['apple'] });
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(input.value).toBe(''));
    expect(input.getAttribute('aria-expanded')).toBe(baseName === 'aria' ? 'true' : 'false');
  });

  it('keeps the text with keepSearchOnSelect', async () => {
    const input = setup({ keepSearchOnSelect: true });
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await screen.findByRole('button', { name: 'Remove Apple', hidden: true });
    expect(input.value).toBe('app');
    expect(screen.getAllByRole('option')).toHaveLength(1);
  });

  it('calls onInputValueChange with an empty string exactly once for a controlled input', async () => {
    const onInputValueChange = vi.fn();
    render(<Controlled api={api} onInputValueChange={onInputValueChange} />);
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    focus(input);
    type(baseName, input, 'app');
    await screen.findByRole('option', { name: 'Apple' });
    onInputValueChange.mockClear();
    fireEvent.click(screen.getByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(input.value).toBe(''));
    expect(onInputValueChange.mock.calls.filter(([next]) => next === '')).toHaveLength(1);
    expect(onInputValueChange).toHaveBeenCalledTimes(1);
  });

  it('does not clear a controlled input with keepSearchOnSelect', async () => {
    const onInputValueChange = vi.fn();
    render(<Controlled api={api} onInputValueChange={onInputValueChange} shouldKeep />);
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    focus(input);
    type(baseName, input, 'app');
    await screen.findByRole('option', { name: 'Apple' });
    onInputValueChange.mockClear();
    fireEvent.click(screen.getByRole('option', { name: 'Apple' }));
    await screen.findByRole('button', { name: 'Remove Apple', hidden: true });
    expect(input.value).toBe('app');
    expect(onInputValueChange).not.toHaveBeenCalled();
  });

  it('leaves the text alone when a chip is removed', async () => {
    const onInputValueChange = vi.fn();
    render(
      <api.MultiSelect
        options={options}
        aria-label="Food"
        defaultValue={['apple']}
        onInputValueChange={onInputValueChange}
      />
    );
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    focus(input);
    type(baseName, input, 'pe');
    onInputValueChange.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple', hidden: true }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Remove Apple', hidden: true })).toBeNull()
    );
    expect(onInputValueChange).not.toHaveBeenCalled();
  });

  const liveRegion = () =>
    screen
      .getAllByRole('status')
      .find((element) => element.dataset.slot === 'multi-select-live-region');

  it('announces list selection and chip removal in a polite live region', async () => {
    const input = setup();

    expect(liveRegion()?.getAttribute('aria-live')).toBe('polite');
    expect(liveRegion()?.textContent).toBe('');
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Apple selected, 1 selected'));
    expect(
      liveRegion()?.matches('[aria-hidden="true"], [aria-hidden="true"] *, [inert], [inert] *')
    ).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple', hidden: true }));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Apple removed, 0 selected'));
  });

  it('lets the announcements be overridden through labels', async () => {
    const input = setup({
      labels: { optionSelected: (label, count) => `${label} ok ${count}` },
    });
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Apple ok 1'));
  });

  it('does not announce the initial selection', async () => {
    setup({ defaultValue: ['apple'] });
    await act(async () => {
      await Promise.resolve();
    });
    expect(liveRegion()?.textContent).toBe('');
  });

  it('clears search and announces a trigger selection', async () => {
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
      screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', { name: /Food/ })
    );
    const input = await screen.findByRole(baseName === 'aria' ? 'searchbox' : 'combobox', {
      name: 'Search food',
    });
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect((input as HTMLInputElement).value).toBe(''));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Apple selected, 1 selected'));
    expect(
      liveRegion()?.matches('[aria-hidden="true"], [aria-hidden="true"] *, [inert], [inert] *')
    ).toBe(false);
  });

  it('does not announce Clear', async () => {
    render(
      <api.MultiSelectRoot options={options} defaultValue={['apple']} presentation="trigger">
        <api.MultiSelectTrigger aria-label="Food">
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectClear />
      </api.MultiSelectRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(liveRegion()?.textContent).toBe('');
  });

  if (baseName !== 'aria') {
    it('stays open after an unfiltered list selection', async () => {
      const input = setup();
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.click(await screen.findByRole('option', { name: 'Pear' }));
      await waitFor(() => expect(liveRegion()?.textContent).toBe('Pear selected, 1 selected'));
      expect(input.getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByRole('listbox')).toBeTruthy();
      expect(input.matches(':focus')).toBe(true);
    });

    it('reopens without a stale or disabled active option', async () => {
      const input = setup({
        options: [{ ...options[0]!, disabled: true }, options[1]!, options[2]!],
      });
      type(baseName, input, 'pe');
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
      await waitFor(() => expect(input.value).toBe(''));
      expect(input.getAttribute('aria-expanded')).toBe('false');
      expect(input.getAttribute('aria-activedescendant')).toBeFalsy();
      expect(input.matches(':focus')).toBe(true);
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findByRole('listbox');
      let active = input.getAttribute('aria-activedescendant');
      if (!active) {
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        active = input.getAttribute('aria-activedescendant');
      }
      const list = screen.getByRole('listbox');
      const before = within(list)
        .getAllByRole('option')
        .map((option) => ({
          id: option.id,
          disabled: option.getAttribute('aria-disabled') === 'true',
          selected: option.getAttribute('aria-selected') === 'true',
        }));
      expect(before.find((option) => option.id === active)).toMatchObject({ disabled: false });
      fireEvent.keyDown(input, { key: 'Enter' });
      // An unfiltered selection leaves the list open; close it and reopen to check the states.
      const toggled = before.find((option) => option.id === active)!;
      await waitFor(() =>
        expect(
          screen
            .getAllByRole('option')
            .find((option) => option.id === active)
            ?.getAttribute('aria-selected')
        ).toBe(String(!toggled.selected))
      );
      fireEvent.keyDown(input, { key: 'Escape' });
      await waitFor(() => expect(input.getAttribute('aria-expanded')).toBe('false'));
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      const reopened = await screen.findByRole('listbox');
      const after = within(reopened)
        .getAllByRole('option')
        .map((option) => ({
          id: option.id,
          disabled: option.getAttribute('aria-disabled') === 'true',
          selected: option.getAttribute('aria-selected') === 'true',
        }));
      expect(after).toEqual(
        before.map((option) => ({
          ...option,
          selected: option.id === active ? !option.selected : option.selected,
        }))
      );
    });

    it('closes the filtered list on reaching maxSelected', async () => {
      const input = setup({ defaultValue: ['carrot'], maxSelected: 2 });
      type(baseName, input, 'pe');
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
      expect(input.matches(':focus')).toBe(true);
      expect(input.getAttribute('aria-activedescendant')).toBeFalsy();
    });
  }

  it('keeps the query and stays silent for rejection and an unrelated controlled change', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <api.MultiSelect
        options={options}
        aria-label="Food"
        value={[]}
        onValueChange={onValueChange}
      />
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    type(baseName, input, 'pe');
    fireEvent.click(await screen.findByRole('option', { name: 'Pear' }));
    expect(onValueChange).toHaveBeenCalledWith(['pear']);
    await act(async () => {
      await Promise.resolve();
    });
    expect((input as HTMLInputElement).value).toBe('pe');
    expect(liveRegion()?.textContent).toBe('');
    rerender(
      <api.MultiSelect
        options={options}
        aria-label="Food"
        value={['carrot']}
        onValueChange={onValueChange}
      />
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect((input as HTMLInputElement).value).toBe('pe');
    expect(liveRegion()?.textContent).toBe('');
  });

  it('announces and clears when the parent accepts synchronously with flushSync', async () => {
    function AcceptedSynchronously() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <api.MultiSelect
          options={options}
          aria-label="Food"
          value={value}
          onValueChange={(next) => flushSync(() => setValue(next))}
        />
      );
    }
    render(<AcceptedSynchronously />);
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    type(baseName, input, 'pe');
    fireEvent.click(await screen.findByRole('option', { name: 'Pear' }));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Pear selected, 1 selected'));
    await waitFor(() => expect((input as HTMLInputElement).value).toBe(''));
  });

  it('announces a controlled selection accepted by the parent', async () => {
    function Accepted() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <api.MultiSelect
          options={options}
          aria-label="Food"
          value={value}
          onValueChange={setValue}
        />
      );
    }
    render(<Accepted />);
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    type(baseName, input, 'pe');
    fireEvent.click(await screen.findByRole('option', { name: 'Pear' }));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Pear selected, 1 selected'));
  });

  it('removes NaN on Backspace', async () => {
    render(
      <api.MultiSelect
        options={[{ value: NaN, label: 'Not a number' }]}
        defaultValue={[NaN]}
        aria-label="Number"
      />
    );
    const input = screen.getByRole('combobox', { name: 'Number' });
    focus(input);
    fireEvent.keyDown(input, { key: 'Backspace' });
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Not a number removed, 0 selected'));
  });

  it('announces Backspace removal', async () => {
    const input = setup({ defaultValue: ['apple'] });
    fireEvent.keyDown(input, { key: 'Backspace' });
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Apple removed, 0 selected'));
  });

  it('announces repeated identical changes after an unannounced reset', async () => {
    const formRef = createRef<HTMLFormElement>();
    render(
      <form ref={formRef}>
        <api.MultiSelect options={options} aria-label="Food" />
        <button type="reset">Reset</button>
      </form>
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    focus(input);
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Apple selected, 1 selected'));
    const first = within(liveRegion()!).getByText('Apple selected, 1 selected');
    act(() => formRef.current!.reset());
    await act(async () => {
      await Promise.resolve();
    });
    expect(liveRegion()?.textContent).toBe('Apple selected, 1 selected');
    focus(input);
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() =>
      expect(within(liveRegion()!).getByText('Apple selected, 1 selected')).not.toBe(first)
    );
  });
});

describe('React Aria trigger active option', () => {
  const liveRegion = () =>
    screen
      .getAllByRole('status')
      .find((element) => element.dataset.slot === 'multi-select-live-region');
  it('keeps the toggled option as the focused and announced active option', async () => {
    render(
      <Aria.MultiSelectRoot options={options} presentation="trigger">
        <Aria.MultiSelectTrigger aria-label="Food">
          <Aria.MultiSelectValue />
        </Aria.MultiSelectTrigger>
        <Aria.MultiSelectContent>
          <Aria.MultiSelectSearch aria-label="Search food" />
          <Aria.MultiSelectList>
            {(option) => <Aria.MultiSelectItem key={option.value} option={option} />}
          </Aria.MultiSelectList>
        </Aria.MultiSelectContent>
      </Aria.MultiSelectRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: /Food/ }));
    const input = (await screen.findByRole('searchbox', {
      name: 'Search food',
    })) as HTMLInputElement;
    type('aria', input, 'pe');
    await screen.findByRole('option', { name: 'Pear' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyUp(input, { key: 'Enter' });
    await waitFor(() => expect(input.value).toBe(''));
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Pear selected, 1 selected'));
    const activeName = () => {
      const id = input.getAttribute('aria-activedescendant');
      return (
        screen.queryAllByRole('option').find((option) => option.id === id)?.textContent ?? null
      );
    };
    await waitFor(() => expect(activeName()).toBe('Pear'));
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyUp(input, { key: 'Enter' });
    await waitFor(() => expect(liveRegion()?.textContent).toBe('Pear removed, 0 selected'));
    expect(screen.getByRole('option', { name: 'Pear' }).getAttribute('aria-selected')).toBe(
      'false'
    );
  });
});

describe('React Aria trigger IME', () => {
  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'does not select on a composition Enter: %o',
    async (composition) => {
      render(
        <Aria.MultiSelectRoot options={options} presentation="trigger">
          <Aria.MultiSelectTrigger aria-label="Food">
            <Aria.MultiSelectValue />
          </Aria.MultiSelectTrigger>
          <Aria.MultiSelectContent>
            <Aria.MultiSelectSearch aria-label="Search food" />
            <Aria.MultiSelectList>
              {(option) => <Aria.MultiSelectItem key={option.value} option={option} />}
            </Aria.MultiSelectList>
          </Aria.MultiSelectContent>
        </Aria.MultiSelectRoot>
      );
      fireEvent.click(screen.getByRole('button', { name: /Food/ }));
      const input = await screen.findByRole('searchbox', { name: 'Search food' });
      type('aria', input, 'pe');
      await screen.findByRole('option', { name: 'Pear' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter', ...composition });
      expect((input as HTMLInputElement).value).toBe('pe');
      expect(screen.getByRole('option', { name: 'Pear' }).getAttribute('aria-selected')).toBe(
        'false'
      );
    }
  );
});
