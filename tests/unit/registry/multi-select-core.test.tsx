import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MultiSelectRoot, useMultiSelect } from '@/registry/shared/components/multi-select';

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

function Controls() {
  const { value, setValue, labels } = useMultiSelect();
  return (
    <>
      <output>{value.join(',')}</output>
      <button type="button" onClick={() => setValue(['a'])}>
        {labels.remove('Alpha')}
      </button>
      <button type="button" onClick={() => setValue(['a', 'b'])}>
        Both
      </button>
      <button type="button" onClick={() => setValue([])}>
        Clear
      </button>
    </>
  );
}

describe('multi-select shared state', () => {
  it('updates uncontrolled selection and submits each value', () => {
    render(
      <form data-testid="form">
        <MultiSelectRoot options={options} name="choice">
          <Controls />
        </MultiSelectRoot>
      </form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Both' }));
    expect(screen.getAllByRole('status')[0].textContent).toBe('a,b');
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('choice')).toEqual([
      'a',
      'b',
    ]);
  });

  it('emits controlled changes without changing the displayed value', () => {
    const onValueChange = vi.fn();
    render(
      <MultiSelectRoot options={options} value={[]} onValueChange={onValueChange}>
        <Controls />
      </MultiSelectRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Both' }));
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b']);
    expect(screen.getAllByRole('status')[0].textContent).toBe('');
  });

  it('enforces the selection limit and permits removal', () => {
    const onValueChange = vi.fn();
    render(
      <MultiSelectRoot
        options={options}
        defaultValue={['a']}
        maxSelected={1}
        onValueChange={onValueChange}
      >
        <Controls />
      </MultiSelectRoot>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Both' }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getAllByRole('status')[0].textContent).toBe('a');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onValueChange).toHaveBeenCalledWith([]);
  });

  it('uses supplied labels and prevents changes and form submission when disabled', () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <MultiSelectRoot
          options={options}
          defaultValue={['a']}
          name="choice"
          disabled
          labels={{ remove: (label) => `Quitar ${label}` }}
          onValueChange={onValueChange}
        >
          <Controls />
        </MultiSelectRoot>
      </form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Alpha' }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).getAll('choice')).toEqual(
      []
    );
  });
});
