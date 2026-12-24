import {
  Field as FormischField,
  Form as FormischForm,
  reset as resetFormisch,
  useForm as useFormisch,
} from '@formisch/react';
import { useForm as useTanStack } from '@tanstack/react-form';
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Controller, useForm as useReactHookForm } from 'react-hook-form';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

// The Aria and Formisch paths are slow on this VM when the whole suite runs in parallel.
configure({ asyncUtilTimeout: 4000 });

// Lets microtasks and a macrotask run, so a promise-based onCreate has been called.
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

// A create or tag commits in two steps: the chip appears first, then the root clears the text (and
// closes the list on Base UI and Radix). Typing between the two steps lets Base UI's reset on close
// erase the new text, so wait until the input is empty before typing again.
const settled = (input: HTMLInputElement) => waitFor(() => expect(input.value).toBe(''));

type Api = typeof Base | typeof Aria;
type Submit = (value: { tags: string[] }) => void;
type CaseProps = {
  api: Api;
  onSubmit: Submit;
  onCreate?: (
    query: string
  ) => { value: string; label: string } | Promise<{ value: string; label: string }>;
};

const options = [{ value: 'design', label: 'Design' }];
const create = (query: string) => ({ value: `id-${query}`, label: query });

function ReactHookFormCase({ api, onSubmit, onCreate = create }: CaseProps) {
  const form = useReactHookForm<{ tags: string[] }>({ defaultValues: { tags: [] } });
  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
      <Controller
        name="tags"
        control={form.control}
        render={({ field }) => (
          <api.MultiSelect
            aria-label="Tags"
            name={field.name}
            options={options}
            value={field.value}
            onValueChange={field.onChange}
            onCreate={onCreate}
            freeTags
          />
        )}
      />
      <button type="submit">Send</button>
      <button type="button" onClick={() => form.reset()}>
        Library reset
      </button>
    </form>
  );
}

function TanStackCase({ api, onSubmit, onCreate = create }: CaseProps) {
  const form = useTanStack({
    defaultValues: { tags: [] as string[] },
    onSubmit: ({ value }) => onSubmit(value),
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="tags">
        {(field) => (
          <api.MultiSelect
            aria-label="Tags"
            name={field.name}
            options={options}
            value={field.state.value}
            onValueChange={field.handleChange}
            onCreate={onCreate}
            freeTags
          />
        )}
      </form.Field>
      <button type="submit">Send</button>
      <button type="button" onClick={() => form.reset()}>
        Library reset
      </button>
    </form>
  );
}

const schema = v.object({ tags: v.array(v.string()) });
function FormischCase({ api, onSubmit, onCreate = create }: CaseProps) {
  const form = useFormisch({ schema, initialInput: { tags: [] as string[] } });
  return (
    <FormischForm of={form} onSubmit={onSubmit}>
      <FormischField of={form} path={['tags']}>
        {(field) => (
          <api.MultiSelect
            aria-label="Tags"
            name="tags"
            options={options}
            value={field.input}
            onValueChange={field.onChange}
            onCreate={onCreate}
            freeTags
          />
        )}
      </FormischField>
      <button type="submit">Send</button>
      <button type="button" onClick={() => resetFormisch(form)}>
        Library reset
      </button>
    </FormischForm>
  );
}

const cases = [
  ['react-hook-form', ReactHookFormCase],
  ['tanstack-form', TanStackCase],
  ['formisch', FormischCase],
] as const;

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('multi-select modes with forms on %s', (baseName, api) => {
  describe.each(cases)('%s', (_library, Case) => {
    it('submits a created value and a free tag as a plain array, then resets', async () => {
      const onSubmit = vi.fn();
      render(<Case api={api as Api} onSubmit={onSubmit} />);
      const input = screen.getByRole('combobox', { name: 'Tags' }) as HTMLInputElement;
      act(() => input.focus());
      const type = (value: string) =>
        baseName === 'aria'
          ? fireEvent.change(input, { target: { value } })
          : fireEvent.input(input, { target: { value }, inputType: 'insertText' });
      type('Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
      await settled(input);
      type('free');
      // Wait for the list to follow the new text, so no row of the old text can look active.
      await screen.findByRole('option', { name: 'Create "free"' });
      fireEvent.keyDown(input, { key: 'Enter' });
      await screen.findByRole('button', { name: 'Remove free', hidden: true });
      const form = input.form!;
      expect(new FormData(form).getAll('tags')).toEqual(['id-Plum', 'free']);
      await act(async () => form.requestSubmit());
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit.mock.calls[0]![0]).toEqual({ tags: ['id-Plum', 'free'] });
      expect(JSON.stringify(onSubmit.mock.calls[0]![0])).not.toContain('multi-select-create');
      await act(async () => form.reset());
      await waitFor(() => expect(new FormData(form).getAll('tags')).toEqual([]));
    });

    it('ignores a create that finishes after a library reset', async () => {
      let resolveCreate!: (option: { value: string; label: string }) => void;
      const onCreate = () =>
        new Promise<{ value: string; label: string }>((resolve) => {
          resolveCreate = resolve;
        });
      render(<Case api={api as Api} onSubmit={vi.fn()} onCreate={onCreate} />);
      const input = screen.getByRole('combobox', { name: 'Tags' }) as HTMLInputElement;
      act(() => input.focus());
      // Something is selected first, so the reset visibly changes the value. A reset that leaves the
      // value unchanged cannot be detected; that case uses cancelCreate.
      if (baseName === 'aria') fireEvent.change(input, { target: { value: 'seed' } });
      else fireEvent.input(input, { target: { value: 'seed' }, inputType: 'insertText' });
      fireEvent.keyDown(input, { key: 'Enter' });
      await screen.findByRole('button', { name: 'Remove seed', hidden: true });
      await settled(input);
      if (baseName === 'aria') fireEvent.change(input, { target: { value: 'Plum' } });
      else fireEvent.input(input, { target: { value: 'Plum' }, inputType: 'insertText' });
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      await flush();
      fireEvent.click(screen.getByText('Library reset'));
      await act(async () => resolveCreate({ value: 'id-Plum', label: 'Plum' }));
      expect(screen.queryByRole('button', { name: 'Remove Plum', hidden: true })).toBeNull();
      await waitFor(() => expect(new FormData(input.form!).getAll('tags')).toEqual([]));
      // Positive control: the same field still works after the reset.
      if (baseName === 'aria') fireEvent.change(input, { target: { value: 'Pear' } });
      else fireEvent.input(input, { target: { value: 'Pear' }, inputType: 'insertText' });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(await screen.findByRole('button', { name: 'Remove Pear', hidden: true })).toBeTruthy();
    });
  });
});
