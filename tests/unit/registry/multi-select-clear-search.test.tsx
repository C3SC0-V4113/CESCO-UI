import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef, useState } from 'react';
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

  it('clears the text, keeps focus and the open list, and shows every option', async () => {
    const input = setup();
    type(baseName, input, 'app');
    fireEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(input.value).toBe(''));
    expect(input.matches(':focus')).toBe(true);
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
    expect(screen.getByRole('listbox')).toBeTruthy();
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
    it('does not toggle the stale index on a second Enter', async () => {
      const input = setup();
      type(baseName, input, 'pe');
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
      await waitFor(() => expect(input.value).toBe(''));
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(screen.queryByRole('button', { name: 'Remove Apple', hidden: true })).toBeNull();
      expect(screen.getByRole('button', { name: 'Remove Pear', hidden: true })).toBeTruthy();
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
