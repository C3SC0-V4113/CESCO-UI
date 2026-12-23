import {
  Field as FormischField,
  Form as FormischForm,
  useForm as useFormisch,
} from '@formisch/react';
import { useForm as useTanStack } from '@tanstack/react-form';
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ComponentProps } from 'react';
import { Controller, useForm as useReactHookForm } from 'react-hook-form';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

configure({ asyncUtilTimeout: 4000 });

type Api = typeof Base | typeof Aria;
type Root = ComponentProps<typeof Base.MultiSelectRoot>;

const flat = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear', disabled: true },
  { value: 'carrot', label: 'Carrot' },
  { value: 'cabbage', label: 'Cabbage' },
];
const grouped = [
  { value: 'apple', label: 'Apple', group: 'Fruit' },
  { value: 'plum', label: 'Plum', group: 'Fruit' },
  { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
  { value: 'leek', label: 'Leek', group: 'Vegetables', disabled: true },
];

function type(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') fireEvent.change(input, { target: { value } });
  else fireEvent.input(input, { target: { value }, inputType: 'insertText' });
}
// The first status region is the selection announcer; the second one reports loading.
const live = () => screen.getAllByRole('status', { hidden: true })[0]!;
const chips = () =>
  screen
    .queryAllByRole('button', { name: /^Remove /, hidden: true })
    .map((button) => button.getAttribute('aria-label')!.replace('Remove ', ''))
    .sort();

interface CaseProps {
  api: Api;
  presentation?: 'chips' | 'trigger';
  hasSelectAll?: boolean;
  hasGroupToggle?: boolean;
  extra?: Partial<Root>;
  options?: typeof flat;
  hasHelpers?: boolean;
}
function Helpers({ api }: { api: Api }) {
  const ms = api.useMultiSelect();
  return (
    <>
      <button type="button" onClick={() => ms.selectAll()}>
        hook select all
      </button>
      <button type="button" onClick={() => ms.clearAll()}>
        hook clear all
      </button>
      <span>
        {ms.getGroupState(ms.options).state}:{ms.getGroupState(ms.options).selected}
      </span>
    </>
  );
}
function Case({
  api,
  presentation = 'chips',
  hasSelectAll,
  hasGroupToggle,
  extra,
  options = flat,
  hasHelpers,
}: CaseProps) {
  const A = api as typeof Base;
  const list = (
    <A.MultiSelectList hasSelectAll={hasSelectAll} hasGroupToggle={hasGroupToggle}>
      {(option) => <A.MultiSelectItem key={option.value} option={option} />}
    </A.MultiSelectList>
  );
  return (
    <A.MultiSelectRoot options={options} presentation={presentation} {...(extra as object)}>
      {presentation === 'trigger' ? (
        <>
          <A.MultiSelectTrigger aria-label="Food">
            <A.MultiSelectValue />
          </A.MultiSelectTrigger>
          <A.MultiSelectContent>
            <A.MultiSelectSearch aria-label="Search food" />
            <A.MultiSelectEmpty />
            {list}
          </A.MultiSelectContent>
        </>
      ) : (
        <>
          <A.MultiSelectChips>
            <A.MultiSelectChipList />
            <A.MultiSelectInput aria-label="Food" />
          </A.MultiSelectChips>
          <A.MultiSelectContent>
            <A.MultiSelectEmpty />
            {list}
          </A.MultiSelectContent>
        </>
      )}
      {hasHelpers && <Helpers api={api} />}
    </A.MultiSelectRoot>
  );
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('MultiSelect bulk selection %s', (baseName, api) => {
  const A = api as Api;
  const open = async (props: Omit<CaseProps, 'api'> = {}) => {
    const view = render(<Case api={A} {...props} />);
    if (props.presentation === 'trigger') {
      fireEvent.click(
        screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', { name: /Food/ })
      );
      await screen.findByRole('listbox');
      return { view, input: null as unknown as HTMLInputElement };
    }
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findByRole('listbox');
    return { view, input };
  };
  const row = (name: string | RegExp) => screen.findByRole('option', { name });

  it('renders nothing without the opt-in', async () => {
    await open();
    await row('Apple');
    expect(screen.queryByRole('option', { name: /Select all|Deselect all/ })).toBeNull();
  });

  it('selects every enabled option, announces once and flips to Deselect all', async () => {
    await open({ hasSelectAll: true });
    const all = await row('Select all');
    expect(all.getAttribute('aria-selected')).not.toBe('true');
    fireEvent.click(all);
    await waitFor(() => expect(chips()).toEqual(['Apple', 'Cabbage', 'Carrot']));
    expect(live().textContent).toBe('3 selected');
    expect(screen.getAllByText('3 selected')).toHaveLength(1);
    fireEvent.click(await row('Deselect all'));
    await waitFor(() => expect(chips()).toEqual([]));
    expect(live().textContent).toBe('0 selected');
  });

  it('only selects what the search leaves visible and keeps the rest', async () => {
    const { input } = await open({ hasSelectAll: true, extra: { defaultValue: ['apple'] } });
    type(baseName, input, 'ca');
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Pear' })).toBeNull());
    fireEvent.click(await row('Select all'));
    await waitFor(() => expect(chips()).toEqual(['Apple', 'Cabbage', 'Carrot']));
    expect(input.value).toBe('ca');
    expect(screen.queryByRole('option', { name: 'Apple' })).toBeNull();
    // Deselecting acts on the visible options only.
    fireEvent.click(await row('Deselect all'));
    await waitFor(() => expect(chips()).toEqual(['Apple']));
  });

  it('hides Select all when nothing is visible', async () => {
    const { input } = await open({ hasSelectAll: true });
    await row('Select all');
    type(baseName, input, 'zzz');
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Select all' })).toBeNull());
  });

  it('stops at maxSelected, and the full row becomes a deselect instead of a dead end', async () => {
    await open({ hasSelectAll: true, extra: { maxSelected: 2 } });
    fireEvent.click(await row('Select all'));
    await waitFor(() => expect(chips()).toEqual(['Apple', 'Carrot']));
    expect(live().textContent).toBe('2 selected');
    const full = await row(/^Deselect all/);
    expect(full.getAttribute('aria-disabled')).not.toBe('true');
    expect(full.hasAttribute('data-disabled')).toBe(false);
    fireEvent.click(full);
    await waitFor(() => expect(chips()).toEqual([]));
    expect(live().textContent).toBe('0 selected');
  });

  it('disables a group row at the limit when none of the group is selected', async () => {
    await open({
      hasGroupToggle: true,
      options: grouped,
      extra: { maxSelected: 1, defaultValue: ['carrot'] },
    });
    const fruit = await row(/Select Fruit/);
    expect(
      fruit.getAttribute('aria-disabled') === 'true' || fruit.hasAttribute('data-disabled')
    ).toBe(true);
    const vegetables = await row(/Deselect Vegetables/);
    expect(vegetables.getAttribute('aria-disabled')).not.toBe('true');
    fireEvent.click(vegetables);
    await waitFor(() => expect(chips()).toEqual([]));
  });

  it('never submits a bulk row through the form', async () => {
    render(
      <form aria-label="Order">
        <Case api={A} hasSelectAll extra={{ name: 'food' }} />
      </form>
    );
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.click(await row('Select all'));
    await waitFor(() => expect(chips()).toEqual(['Apple', 'Cabbage', 'Carrot']));
    const data = new FormData(screen.getByRole('form', { name: 'Order' }) as HTMLFormElement);
    expect(data.getAll('food')).toEqual(['apple', 'carrot', 'cabbage']);
  });

  it('works from the keyboard', async () => {
    const { input } = await open({ hasSelectAll: true });
    await row('Select all');
    await waitFor(() =>
      expect(input.getAttribute('aria-activedescendant')).toBe(
        screen.getByRole('option', { name: 'Select all' }).id
      )
    );
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(chips()).toEqual(['Apple', 'Cabbage', 'Carrot']));
  });

  it('keeps the rows when the list closes and reopens', async () => {
    const { input } = await open({ hasSelectAll: true });
    await row('Select all');
    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const all = await row('Select all');
    await waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBe(all.id));
  });

  it('works in trigger mode', async () => {
    await open({ presentation: 'trigger', hasSelectAll: true });
    fireEvent.click(await row('Select all'));
    // The trigger summary and the live region.
    await waitFor(() =>
      expect(screen.getAllByText('3 selected', { selector: 'span' }).length).toBe(2)
    );
    expect(live().textContent).toBe('3 selected');
  });

  it('exposes the helpers in the hook', async () => {
    render(<Case api={A} hasHelpers options={flat} />);
    expect(screen.getByText('none:0')).toBeTruthy();
    fireEvent.click(screen.getByText('hook select all'));
    await screen.findByText('all:3');
    expect(live().textContent).toBe('3 selected');
    fireEvent.click(screen.getByText('hook clear all'));
    await screen.findByText('none:0');
    expect(live().textContent).toBe('0 selected');
  });

  describe('groups', () => {
    it('toggles a whole group and shows all, some and none', async () => {
      await open({ hasGroupToggle: true, options: grouped });
      const fruit = await row('Select Fruit');
      expect(fruit.getAttribute('data-state')).toBe('none');
      fireEvent.click(fruit);
      await waitFor(() => expect(chips()).toEqual(['Apple', 'Plum']));
      expect(live().textContent).toBe('2 selected');
      const all = await row('Deselect Fruit');
      expect(all.getAttribute('data-state')).toBe('all');
      // The other group is untouched, and its disabled option is not eligible.
      expect((await row('Select Vegetables')).getAttribute('data-state')).toBe('none');
      fireEvent.click(await row('Plum'));
      const some = await row(/Select Fruit/);
      expect(some.getAttribute('data-state')).toBe('some');
      expect(some.textContent).toContain('1 of 2 selected');
      fireEvent.click(some);
      await waitFor(() => expect(chips()).toEqual(['Apple', 'Plum']));
      fireEvent.click(await row('Deselect Fruit'));
      await waitFor(() => expect(chips()).toEqual([]));
      // A group whose only option is disabled is fully selected by its enabled ones.
      fireEvent.click(await row('Select Vegetables'));
      await waitFor(() => expect(chips()).toEqual(['Carrot']));
      expect((await row('Deselect Vegetables')).getAttribute('data-state')).toBe('all');
    });

    it('hides the toggle of a group that the search empties', async () => {
      const { input } = await open({ hasGroupToggle: true, options: grouped });
      await row('Select Fruit');
      type(baseName, input, 'carr');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'Apple' })).toBeNull());
      expect(screen.queryByRole('option', { name: /Fruit/ })).toBeNull();
      await row('Select Vegetables');
    });

    it('offers Select all above the groups too', async () => {
      await open({ hasSelectAll: true, hasGroupToggle: true, options: grouped });
      fireEvent.click(await row('Select all'));
      await waitFor(() => expect(chips()).toEqual(['Apple', 'Carrot', 'Plum']));
      expect((await row('Deselect Fruit')).getAttribute('data-state')).toBe('all');
    });
  });
});

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('MultiSelect bulk selection with form libraries %s', (_name, api) => {
  const A = api as Api;
  const form = (onChange: (value: string[]) => void) => {
    const Inner = ({ value, set }: { value: string[]; set: (value: string[]) => void }) => (
      <Case
        api={A}
        hasSelectAll
        extra={{
          name: 'food',
          value,
          onValueChange: (next: (string | number)[]) => {
            onChange(next as string[]);
            set(next as string[]);
          },
        }}
      />
    );
    return Inner;
  };
  const selectEverything = async () => {
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'Select all' }));
    await waitFor(() => expect(chips()).toEqual(['Apple', 'Cabbage', 'Carrot']));
  };

  it('react-hook-form receives a plain array', async () => {
    const onSubmit = vi.fn();
    const Inner = form(() => {});
    function Host() {
      const f = useReactHookForm<{ food: string[] }>({ defaultValues: { food: [] } });
      return (
        <form onSubmit={(event) => void f.handleSubmit(onSubmit)(event)}>
          <Controller
            name="food"
            control={f.control}
            render={({ field }) => <Inner value={field.value} set={field.onChange} />}
          />
          <button type="submit">Send</button>
        </form>
      );
    }
    render(<Host />);
    await selectEverything();
    fireEvent.click(screen.getByText('Send'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toEqual({ food: ['apple', 'carrot', 'cabbage'] });
  });

  it('TanStack Form receives a plain array', async () => {
    const onSubmit = vi.fn();
    const Inner = form(() => {});
    function Host() {
      const f = useTanStack({
        defaultValues: { food: [] as string[] },
        onSubmit: ({ value }) => onSubmit(value),
      });
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void f.handleSubmit();
          }}
        >
          <f.Field name="food">
            {(field) => <Inner value={field.state.value} set={field.handleChange} />}
          </f.Field>
          <button type="submit">Send</button>
        </form>
      );
    }
    render(<Host />);
    await selectEverything();
    fireEvent.click(screen.getByText('Send'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toEqual({ food: ['apple', 'carrot', 'cabbage'] });
  });

  it('Formisch receives a plain array', async () => {
    const onSubmit = vi.fn();
    const Inner = form(() => {});
    const schema = v.object({ food: v.array(v.string()) });
    function Host() {
      const f = useFormisch({ schema, initialInput: { food: [] as string[] } });
      return (
        <FormischForm of={f} onSubmit={onSubmit}>
          <FormischField of={f} path={['food']}>
            {(field) => <Inner value={field.input} set={field.onChange} />}
          </FormischField>
          <button type="submit">Send</button>
        </FormischForm>
      );
    }
    render(<Host />);
    await selectEverything();
    fireEvent.click(screen.getByText('Send'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toEqual({ food: ['apple', 'carrot', 'cabbage'] });
  });
});
