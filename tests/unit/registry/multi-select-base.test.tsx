import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'apple', label: 'Apple', group: 'Fruit' },
  { value: 'pear', label: 'Pear', group: 'Fruit', disabled: true },
  { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
];

describe.each([
  ['base', Base],
  ['radix', Radix],
] as const)('MultiSelect %s', (_name, api) => {
  it('filters grouped options and selects an enabled item', async () => {
    render(<api.MultiSelect options={options} aria-label="Food" />);
    const input = screen.getByRole('combobox', { name: 'Food' });
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: 'Apple' }, inputType: 'insertText' });
    const apple = await screen.findByRole('option', { name: 'Apple' });
    expect(screen.getByText('Fruit')).toBeTruthy();
    fireEvent.click(apple);
    expect(await screen.findByRole('button', { name: 'Remove Apple' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove Apple' })).toBeNull());
  });

  it('opens a summary trigger and offers search with a multi-select list', async () => {
    render(
      <api.MultiSelectRoot options={options}>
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
    fireEvent.click(screen.getByRole('combobox', { name: 'Food' }));
    const list = await screen.findByRole('listbox');
    expect(list.getAttribute('aria-multiselectable')).toBe('true');
    expect(screen.getByRole('option', { name: 'Pear' }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('combobox', { name: 'Search food' })).toBeTruthy();
    fireEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(screen.getByText('1 selected')).toBeTruthy();
  });

  it('renders overflow, enforces limits, and serializes selected values', async () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <api.MultiSelectRoot
          options={options}
          defaultValue={['apple', 'carrot']}
          maxSelected={2}
          name="food"
          onValueChange={onValueChange}
          labels={{ overflow: (n) => `${n} more` }}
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
      </form>
    );
    expect(screen.getByText('1 more')).toBeTruthy();
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('food')).toEqual([
      'apple',
      'carrot',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Apple' }));
    expect(onValueChange).toHaveBeenCalledWith(['carrot']);
  });
});
