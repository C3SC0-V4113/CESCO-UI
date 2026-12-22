import {
  Field as FormischField,
  Form as FormischForm,
  useForm as useFormisch,
} from '@formisch/react';
import { useForm as useTanStack } from '@tanstack/react-form';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Controller, useForm as useReactHookForm } from 'react-hook-form';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

type Api = typeof Base | typeof Aria;
type Submit = (value: { tags: string[] }) => void;

const options = [{ value: 'design', label: 'Design' }];
const create = (query: string) => ({ value: `id-${query}`, label: query });

function ReactHookFormCase({ api, onSubmit }: { api: Api; onSubmit: Submit }) {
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
            onCreate={create}
            freeTags
          />
        )}
      />
      <button type="submit">Send</button>
    </form>
  );
}

function TanStackCase({ api, onSubmit }: { api: Api; onSubmit: Submit }) {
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
            onCreate={create}
            freeTags
          />
        )}
      </form.Field>
      <button type="submit">Send</button>
    </form>
  );
}

const schema = v.object({ tags: v.array(v.string()) });
function FormischCase({ api, onSubmit }: { api: Api; onSubmit: Submit }) {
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
            onCreate={create}
            freeTags
          />
        )}
      </FormischField>
      <button type="submit">Send</button>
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
      type('free');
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
  });
});
