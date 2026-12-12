import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Field, FieldError } from '@/components/ui/field';
import * as api from '@/registry/bases/aria/multi-select/multi-select';

const options = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
];

describe('aria multi-select', () => {
  it('opens all options on click without typing', async () => {
    render(<api.MultiSelect options={options} aria-label="Food" />);
    const input = screen.getByRole('combobox', { name: 'Food' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.pointerDown(input, { button: 0 });
    fireEvent.pointerUp(input, { button: 0 });
    fireEvent.click(input);
    expect(await screen.findByRole('listbox')).toBeTruthy();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Apple',
      'Pear',
    ]);
  });
  it('shows selected chips with removable labels', () => {
    render(<api.MultiSelect options={options} defaultValue={['apple']} aria-label="Food" />);
    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeTruthy();
    const remove = screen.getByRole('button', { name: 'Remove Apple' });
    fireEvent.pointerDown(remove, { button: 0 });
    fireEvent.pointerUp(remove, { button: 0 });
    fireEvent.click(remove);
    expect(screen.queryByRole('button', { name: 'Remove Apple' })).toBeNull();
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('does not open on a cancelled touch and opens on a confirmed tap', async () => {
    render(
      <api.MultiSelectRoot options={options}>
        <api.MultiSelectChips data-testid="chips">
          <api.MultiSelectInput aria-label="Food" />
        </api.MultiSelectChips>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    const input = screen.getByRole('combobox', { name: 'Food' });
    const chips = screen.getByTestId('chips');
    expect(fireEvent.pointerDown(chips, { pointerType: 'touch', button: 0 })).toBe(true);
    fireEvent.pointerDown(input, { pointerType: 'touch', button: 0 });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.pointerCancel(input, { pointerType: 'touch' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.pointerDown(input, { pointerType: 'touch', button: 0 });
    fireEvent.pointerUp(input, { pointerType: 'touch', button: 0 });
    fireEvent.click(input);
    expect(await screen.findByRole('listbox')).toBeTruthy();
  });
  it('ignores the chips area when its input is disabled', () => {
    render(
      <api.MultiSelectRoot options={options}>
        <api.MultiSelectChips data-testid="chips">
          <api.MultiSelectInput aria-label="Food" disabled />
        </api.MultiSelectChips>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    const chips = screen.getByTestId('chips');
    fireEvent.pointerDown(chips, { button: 0 });
    fireEvent.pointerUp(chips, { button: 0 });
    fireEvent.click(chips);
    expect(screen.getByRole('combobox', { name: 'Food' }).getAttribute('aria-expanded')).toBe(
      'false'
    );
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('leaves other interactive descendants alone', () => {
    render(
      <api.MultiSelectRoot options={options}>
        <api.MultiSelectChips>
          <api.MultiSelectInput aria-label="Food" />
          <button type="button">Other action</button>
        </api.MultiSelectChips>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );
    const button = screen.getByRole('button', { name: 'Other action' });
    expect(fireEvent.pointerDown(button, { button: 0 })).toBe(true);
    fireEvent.pointerUp(button, { button: 0 });
    fireEvent.click(button);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Food' })).not.toHaveFocus();
  });
  it('filters and selects options using the chips input', async () => {
    render(<api.MultiSelect options={options} aria-label="Food" />);
    const input = screen.getByRole('combobox', { name: 'Food' });
    act(() => input.focus());
    fireEvent.change(input, { target: { value: 'App' } });
    const option = await screen.findByRole('option', { name: 'Apple' });
    fireEvent.click(option);
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(await screen.findByRole('button', { name: 'Remove Apple' })).toBeTruthy();
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(screen.queryByRole('button', { name: 'Remove Apple' })).toBeNull();
  });
  it('opens and searches the trigger presentation', async () => {
    render(
      <api.MultiSelectRoot presentation="trigger" options={options}>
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
    fireEvent.click(screen.getByRole('button', { name: /Food/ }));
    expect((await screen.findByRole('listbox')).getAttribute('aria-multiselectable')).toBe('true');
    expect(screen.getByRole('searchbox', { name: 'Search food' })).toBeTruthy();
    fireEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(screen.getByText('1 selected')).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search food' }), {
      target: { value: 'xyz' },
    });
    expect(await screen.findByText('No results')).toBeTruthy();
  });

  it('honors disabled on the trigger while the root stays enabled', () => {
    render(
      <api.MultiSelectRoot presentation="trigger" options={options}>
        <api.MultiSelectTrigger aria-label="Food" disabled>
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );

    const trigger = screen.getByRole('button', { name: /Food/ });
    expect(trigger.hasAttribute('disabled')).toBe(true);
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('maps tabIndex -1 to the React Aria trigger tab order prop', () => {
    render(
      <api.MultiSelectRoot presentation="trigger" options={options}>
        <api.MultiSelectTrigger aria-label="Food" tabIndex={-1}>
          <api.MultiSelectValue />
        </api.MultiSelectTrigger>
        <api.MultiSelectContent>
          <api.MultiSelectList>
            {(option) => <api.MultiSelectItem key={option.value} option={option} />}
          </api.MultiSelectList>
        </api.MultiSelectContent>
      </api.MultiSelectRoot>
    );

    expect(screen.getByRole('button', { name: /Food/ }).tabIndex).toBe(-1);
  });

  it('links Field error text from the invalid trigger', () => {
    render(
      <Field data-invalid="true">
        <api.MultiSelectRoot presentation="trigger" options={options} invalid>
          <api.MultiSelectTrigger aria-label="Food" aria-describedby="food-error">
            <api.MultiSelectValue />
          </api.MultiSelectTrigger>
        </api.MultiSelectRoot>
        <FieldError id="food-error">Choose at least one option.</FieldError>
      </Field>
    );

    const trigger = screen.getByRole('button', { name: /Food/ });
    expect(trigger.getAttribute('data-invalid')).toBe('true');
    expect(trigger.getAttribute('aria-describedby')).toContain('food-error');
    expect(screen.getByText('Choose at least one option.').id).toBe('food-error');
  });
});
