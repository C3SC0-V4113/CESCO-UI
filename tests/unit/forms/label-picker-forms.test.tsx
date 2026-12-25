import {
  Field as FormischField,
  Form as FormischForm,
  reset as resetFormisch,
  useForm as useFormisch,
} from '@formisch/react';
import { useForm as useTanStack } from '@tanstack/react-form';
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { Controller, useForm as useReactHookForm, useWatch } from 'react-hook-form';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/label-picker/label-picker';
import * as Base from '@/registry/bases/base/label-picker/label-picker';
import * as Radix from '@/registry/bases/radix/label-picker/label-picker';

import type { Label } from '@/registry/shared/lib/label-palette';

// Radix measures a radio inside a form with a ResizeObserver, which jsdom does not have.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
);

configure({ asyncUtilTimeout: 4000 });

type Api = typeof Base | typeof Aria;
type Controlled = {
  value: string[];
  onChange: (value: string[]) => void;
  invalid: boolean;
};

const initial: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'destructive' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
];

function Picker({
  api,
  field,
  name,
  canCreate,
}: {
  api: Api;
  field: Controlled;
  name: string;
  canCreate?: boolean | 'dialog';
}) {
  const [options, setOptions] = useState(initial);
  return (
    <api.LabelPickerRoot
      options={options}
      name={name}
      value={field.value}
      onValueChange={field.onChange}
      invalid={field.invalid}
      onCreate={
        canCreate
          ? (draft) => {
              const label = { ...draft, id: draft.name.toLowerCase() };
              setOptions((current) => [...current, label]);
              return label;
            }
          : undefined
      }
    >
      <api.LabelPickerChips>
        <api.LabelPickerChipList />
        <api.LabelPickerInput aria-label="Labels" />
      </api.LabelPickerChips>
      <api.LabelPickerContent>
        <api.LabelPickerEmpty />
        <api.LabelPickerList />
      </api.LabelPickerContent>
      {canCreate === 'dialog' && (
        <>
          <api.LabelPickerCreateTrigger />
          <api.LabelPickerCreateDialog />
        </>
      )}
    </api.LabelPickerRoot>
  );
}

function ReactHookFormHarness({ api, canCreate }: { api: Api; canCreate?: boolean | 'dialog' }) {
  const form = useReactHookForm({ defaultValues: { labels: ['bug'] } });
  const watched = useWatch({ control: form.control, name: 'labels' });
  return (
    <form data-testid="harness">
      <Controller
        name="labels"
        control={form.control}
        rules={{ validate: (value) => value.length > 1 || 'Pick two' }}
        render={({ field, fieldState }) => (
          <Picker
            api={api}
            canCreate={canCreate}
            name={field.name}
            field={{ value: field.value, onChange: field.onChange, invalid: fieldState.invalid }}
          />
        )}
      />
      <output data-testid="value">{JSON.stringify(watched)}</output>
      <button type="button" onClick={() => void form.trigger()}>
        Validate
      </button>
      <button type="button" onClick={() => form.reset()}>
        Reset
      </button>
    </form>
  );
}

function TanStackHarness({ api, canCreate }: { api: Api; canCreate?: boolean | 'dialog' }) {
  const form = useTanStack({ defaultValues: { labels: ['bug'] } });
  return (
    <form data-testid="harness">
      <form.Field
        name="labels"
        validators={{ onChange: ({ value }) => (value.length > 1 ? undefined : 'Pick two') }}
      >
        {(field) => (
          <Picker
            api={api}
            canCreate={canCreate}
            name={field.name}
            field={{
              value: field.state.value,
              onChange: field.handleChange,
              invalid: !field.state.meta.isValid,
            }}
          />
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.values.labels}>
        {(labels) => <output data-testid="value">{JSON.stringify(labels)}</output>}
      </form.Subscribe>
      <button type="button" onClick={() => form.reset()}>
        Reset
      </button>
    </form>
  );
}

const formischSchema = v.object({ labels: v.pipe(v.array(v.string()), v.minLength(2)) });
function FormischHarness({ api, canCreate }: { api: Api; canCreate?: boolean | 'dialog' }) {
  const form = useFormisch({ schema: formischSchema, initialInput: { labels: ['bug'] } });
  return (
    <FormischForm of={form} onSubmit={() => undefined} data-testid="harness">
      <FormischField of={form} path={['labels']}>
        {(field) => (
          <>
            <Picker
              api={api}
              canCreate={canCreate}
              name={field.props.name}
              field={{
                value: field.input as string[],
                onChange: field.onChange as (value: string[]) => void,
                invalid: field.errors !== null,
              }}
            />
            <output data-testid="value">{JSON.stringify(field.input)}</output>
          </>
        )}
      </FormischField>
      <button type="submit">Validate</button>
      <button type="button" onClick={() => resetFormisch(form)}>
        Reset
      </button>
    </FormischForm>
  );
}

const harnesses = {
  'react-hook-form': ReactHookFormHarness,
  'tanstack-form': TanStackHarness,
  formisch: FormischHarness,
} as const;

function type(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') fireEvent.change(input, { target: { value } });
  else fireEvent.input(input, { target: { value }, inputType: 'insertText' });
}
const value = () => JSON.parse(screen.getByTestId('value').textContent!) as string[];
const chips = () =>
  screen
    .queryAllByRole('button', { name: /^Remove /, hidden: true })
    .map((button) => button.getAttribute('aria-label')!.replace('Remove ', ''));

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('label-picker forms on %s', (apiName, api) => {
  describe.each(Object.entries(harnesses))('%s', (library, Harness) => {
    const submitted = () =>
      new FormData(screen.getByTestId('harness') as HTMLFormElement).getAll(
        library === 'formisch' ? '["labels"]' : 'labels'
      );
    const input = () => screen.getByRole('combobox', { name: 'Labels' });
    async function pick(query: string, name: string) {
      act(() => input().focus());
      type(apiName, input(), query);
      fireEvent.click(await screen.findByRole('option', { name }));
      fireEvent.keyDown(input(), { key: 'Escape' });
    }

    it('starts from the initial ids, as chips and as native form data', async () => {
      render(<Harness api={api} />);
      await waitFor(() => expect(value()).toEqual(['bug']));
      expect(chips()).toEqual(['Bug']);
      expect(submitted()).toEqual(['bug']);
    });

    it('adds a selected id', async () => {
      render(<Harness api={api} />);
      await pick('Fea', 'Feature');
      await waitFor(() => expect(value()).toEqual(['bug', 'feature']));
      expect(submitted()).toEqual(['bug', 'feature']);
    });

    it('adds the id of a label created from the search text', async () => {
      render(<Harness api={api} canCreate />);
      await pick('Perf', 'Create label "Perf"');
      await waitFor(() => expect(value()).toEqual(['bug', 'perf']));
      expect(chips()).toEqual(['Bug', 'Perf']);
    });

    it('adds the id of a label created in the dialog', async () => {
      render(<Harness api={api} canCreate="dialog" />);
      fireEvent.click(screen.getByRole('button', { name: 'New label' }));
      const dialog = await screen.findByRole('dialog', { name: 'Create label' });
      fireEvent.change(within(dialog).getByRole('textbox', { name: 'Name' }), {
        target: { value: 'Perf' },
      });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }));
      await waitFor(() => expect(value()).toEqual(['bug', 'perf']));
      expect(chips()).toEqual(['Bug', 'Perf']);
      expect(submitted()).toEqual(['bug', 'perf']);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('restores the initial ids on reset', async () => {
      render(<Harness api={api} />);
      await pick('Fea', 'Feature');
      await waitFor(() => expect(value()).toEqual(['bug', 'feature']));
      fireEvent.click(screen.getByText('Reset'));
      await waitFor(() => expect(value()).toEqual(['bug']));
      await waitFor(() => expect(chips()).toEqual(['Bug']));
      await waitFor(() => expect(submitted()).toEqual(['bug']));
    });

    it('marks the input invalid when validation fails', async () => {
      render(<Harness api={api} />);
      if (library === 'tanstack-form') {
        // TanStack validates on change: go from two ids back to one.
        await pick('Fea', 'Feature');
        fireEvent.click(screen.getByRole('button', { name: 'Remove Feature', hidden: true }));
      } else fireEvent.click(screen.getByText('Validate'));
      await waitFor(() => expect(input().getAttribute('aria-invalid')).toBe('true'));
    });
  });
});
