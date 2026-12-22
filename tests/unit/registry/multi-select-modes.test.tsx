import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

import type * as React from 'react';

const options = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear', disabled: true },
  { value: 'carrot', label: 'Carrot' },
];
const grouped = [
  { value: 'apple', label: 'Apple', group: 'Fruit' },
  { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
];

type Api = typeof Base | typeof Aria;
type Created = { value: string; label: string };

function type(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') fireEvent.change(input, { target: { value } });
  else fireEvent.input(input, { target: { value }, inputType: 'insertText' });
}
const focus = (input: HTMLElement) => act(() => (input as HTMLInputElement).focus());
const createRow = (name: string | RegExp) => screen.queryByRole('option', { name });
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('MultiSelect modes %s', (baseName, api) => {
  const A = api as Api;
  const setup = (extra: Record<string, unknown> = {}) => {
    const onCreate = vi.fn((query: string): Created => ({
      value: query.toLowerCase(),
      label: query,
    }));
    const view = render(
      <A.MultiSelect
        options={options}
        aria-label="Food"
        onCreate={onCreate}
        {...(extra as object)}
      />
    );
    const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
    focus(input);
    return { input, onCreate, view };
  };

  describe('creatable', () => {
    it('offers a real, unselected Create option and creates on click', async () => {
      const { input, onCreate } = setup();
      type(baseName, input, 'Plum');
      const row = await screen.findByRole('option', { name: 'Create "Plum"' });
      expect(row.getAttribute('aria-selected')).not.toBe('true');
      fireEvent.click(row);
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
      expect(onCreate).toHaveBeenCalledWith('Plum');
      await waitFor(() => expect(input.value).toBe(''));
      expect(await screen.findByText('Plum created, 1 selected')).toBeTruthy();
    });

    it('does not offer Create for blank text, an existing label (any case), a chip or at the limit', async () => {
      const { input } = setup({ defaultValue: ['carrot'], maxSelected: 2 });
      type(baseName, input, '   ');
      expect(createRow(/Create/)).toBeNull();
      type(baseName, input, 'apple');
      await screen.findByRole('option', { name: 'Apple' });
      expect(createRow(/Create/)).toBeNull();
      type(baseName, input, 'CARROT');
      expect(createRow(/Create/)).toBeNull();
      type(baseName, input, 'plum');
      await screen.findByRole('option', { name: 'Create "plum"' });
    });

    it('is not offered while loading, and hides Empty when it is', async () => {
      const { input, view } = setup();
      type(baseName, input, 'Plum');
      await screen.findByRole('option', { name: 'Create "Plum"' });
      view.rerender(
        <A.MultiSelect
          options={options}
          aria-label="Food"
          onCreate={() => null}
          loading
          inputValue="Plum"
        />
      );
      await waitFor(() => expect(createRow(/Create/)).toBeNull());
      expect(screen.getAllByText('Loading options')).toHaveLength(2);
      expect(screen.queryByText('No results')).toBeNull();
    });

    it('reaches Create with the arrow keys, exposes it as the active descendant and creates on Enter', async () => {
      const { input, onCreate } = setup();
      type(baseName, input, 'Plum');
      await screen.findByRole('option', { name: 'Create "Plum"' });
      const createId = screen.getByRole('option', { name: 'Create "Plum"' }).id;
      // Not highlighted by itself.
      expect(input.getAttribute('aria-activedescendant')).not.toBe(createId);
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBe(createId));
      fireEvent.keyDown(input, { key: 'Enter' });
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
      expect(onCreate).toHaveBeenCalledTimes(1);
      // The active descendant no longer points at the removed Create row.
      await waitFor(() => expect(screen.queryByRole('option', { name: /Create/ })).toBeNull());
      expect(input.getAttribute('aria-activedescendant')).not.toBe(createId);
    });

    it('Escape never creates', async () => {
      const { input, onCreate } = setup();
      type(baseName, input, 'Plum');
      await screen.findByRole('option', { name: 'Create "Plum"' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Escape' });
      expect(onCreate).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Remove Plum', hidden: true })).toBeNull();
    });

    it('puts Create in a named group of its own when options are grouped', async () => {
      const { input } = setup({ options: grouped });
      type(baseName, input, 'Plum');
      await screen.findByRole('option', { name: 'Create "Plum"' });
      const group = screen.getByRole('group', { name: 'Actions' });
      expect(within(group).getAllByRole('option')).toHaveLength(1);
    });

    it('overrides the Create text and the created announcement', async () => {
      const { input } = setup({
        labels: {
          create: (query: string) => `Crear "${query}"`,
          created: (label: string, count: number) => `${label} creado, ${count}`,
        },
      });
      type(baseName, input, 'Ciruela');
      fireEvent.click(await screen.findByRole('option', { name: 'Crear "Ciruela"' }));
      expect(await screen.findByText('Ciruela creado, 1')).toBeTruthy();
    });

    it('waits for an async onCreate: row disabled, one run, result applied', async () => {
      const pending = deferred<Created | null>();
      const onCreate = vi.fn(() => pending.promise);
      const { input } = setup({ onCreate });
      type(baseName, input, 'Plum');
      const row = await screen.findByRole('option', { name: 'Create "Plum"' });
      fireEvent.click(row);
      await waitFor(() =>
        expect(createRow('Create "Plum"')?.getAttribute('aria-disabled')).toBe('true')
      );
      fireEvent.click(createRow('Create "Plum"')!);
      expect(onCreate).toHaveBeenCalledTimes(1);
      await act(async () => pending.resolve({ value: 'plum', label: 'Plum' }));
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
    });

    it('keeps the text, re-enables the row and announces a failure when onCreate rejects or cancels', async () => {
      const onCreate = vi.fn().mockRejectedValueOnce(new Error('nope')).mockResolvedValueOnce(null);
      const { input } = setup({ onCreate });
      type(baseName, input, 'Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      expect(await screen.findByText('Could not create "Plum"')).toBeTruthy();
      expect(input.value).toBe('Plum');
      const row = await screen.findByRole('option', { name: 'Create "Plum"' });
      expect(row.getAttribute('aria-disabled')).not.toBe('true');
      expect(screen.queryByRole('button', { name: 'Remove Plum', hidden: true })).toBeNull();
      fireEvent.click(row);
      await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));
      expect(input.value).toBe('Plum');
    });

    it('does not clear text typed while the create was pending', async () => {
      const pending = deferred<Created>();
      const { input } = setup({ onCreate: () => pending.promise });
      type(baseName, input, 'Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      type(baseName, input, 'Plumber');
      await act(async () => pending.resolve({ value: 'plum', label: 'Plum' }));
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
      expect(input.value).toBe('Plumber');
    });

    it('with keepSearchOnSelect keeps the text and does not offer the same Create again', async () => {
      const { input } = setup({
        keepSearchOnSelect: true,
        onCreate: () => ({ value: 'ux', label: 'User Experience' }),
      });
      type(baseName, input, 'ux');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "ux"' }));
      await screen.findByRole('button', { name: 'Remove User Experience', hidden: true });
      expect(input.value).toBe('ux');
      await waitFor(() => expect(createRow('Create "ux"')).toBeNull());
      type(baseName, input, 'uxx');
      await screen.findByRole('option', { name: 'Create "uxx"' });
    });

    it('ignores a result that arrives after a native form reset', async () => {
      const pending = deferred<Created>();
      const onValueChange = vi.fn();
      render(
        <form aria-label="f">
          <A.MultiSelect
            name="food"
            options={options}
            aria-label="Reset food"
            onCreate={() => pending.promise}
            onValueChange={onValueChange}
          />
        </form>
      );
      const input = screen.getByRole('combobox', { name: 'Reset food' }) as HTMLInputElement;
      focus(input);
      type(baseName, input, 'Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      act(() => (screen.getByRole('form') as HTMLFormElement).reset());
      await act(async () => pending.resolve({ value: 'plum', label: 'Plum' }));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Remove Plum', hidden: true })).toBeNull();
    });

    it('does not announce or clear when a controlled parent rejects the value, and does once it accepts later', async () => {
      const onValueChange = vi.fn();
      function Parent({ shouldAccept }: { shouldAccept: boolean }) {
        const [value, setValue] = useState<string[]>([]);
        return (
          <A.MultiSelect
            options={options}
            aria-label="Food"
            value={value}
            onCreate={(query) => ({ value: query.toLowerCase(), label: query })}
            onValueChange={(next) => {
              onValueChange(next);
              if (shouldAccept) setValue(next);
            }}
          />
        );
      }
      const { rerender } = render(<Parent shouldAccept={false} />);
      const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
      focus(input);
      type(baseName, input, 'Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['plum']));
      expect(screen.queryByText(/created/)).toBeNull();
      expect(input.value).toBe('Plum');
      rerender(<Parent shouldAccept />);
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      expect(await screen.findByText('Plum created, 1 selected')).toBeTruthy();
    });
  });

  describe('async options', () => {
    it('shows consumer options without filtering and a loading row instead of Empty', async () => {
      const { input, view } = setup({ filter: false, onCreate: undefined });
      type(baseName, input, 'zzz');
      await screen.findByRole('option', { name: 'Apple' });
      expect(screen.getByRole('option', { name: 'Carrot' })).toBeTruthy();
      view.rerender(
        <A.MultiSelect options={[]} aria-label="Food" filter={false} loading inputValue="zzz" />
      );
      await waitFor(() => expect(screen.getAllByText('Loading options')).toHaveLength(2));
      expect(screen.queryByText('No results')).toBeNull();
    });

    it('shows Empty when nothing is loading and nothing matches', async () => {
      const { input } = setup({ filter: false, options: [], onCreate: undefined });
      type(baseName, input, 'zzz');
      expect(await screen.findByText('No results')).toBeTruthy();
    });

    it('keeps the label of a selected value that left the options', async () => {
      const { view } = setup({ defaultValue: ['apple'], onCreate: undefined });
      view.rerender(
        <A.MultiSelect options={[]} aria-label="Food" defaultValue={['apple']} filter={false} />
      );
      expect(
        await screen.findByRole('button', { name: 'Remove Apple', hidden: true })
      ).toBeTruthy();
    });
  });

  describe('free tags', () => {
    const tagSetup = (extra: Record<string, unknown> = {}) =>
      setup({ onCreate: undefined, freeTags: true, tagDelimiters: [','], ...extra });
    const enter = (input: HTMLElement, text: string) => {
      type(baseName, input, text);
      return fireEvent.keyDown(input, { key: 'Enter' });
    };

    it('adds typed text on Enter and prevents a form submit', async () => {
      const { input } = tagSetup();
      type(baseName, input, 'fresh');
      expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
      await screen.findByRole('button', { name: 'Remove fresh', hidden: true });
      expect(input.value).toBe('');
      expect(await screen.findByText('fresh selected, 1 selected')).toBeTruthy();
    });

    it('lets an empty Enter through so a form can submit', () => {
      const { input } = tagSetup();
      expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
    });

    it('adds on a delimiter and drops an empty delimiter', async () => {
      const { input } = tagSetup();
      expect(fireEvent.keyDown(input, { key: ',' })).toBe(false);
      type(baseName, input, 'one');
      expect(fireEvent.keyDown(input, { key: ',' })).toBe(false);
      await screen.findByRole('button', { name: 'Remove one', hidden: true });
    });

    it('dedupes ignoring case and announces the rejection', async () => {
      const { input } = tagSetup({ defaultValue: ['Tag'] });
      enter(input, 'tag');
      expect(await screen.findByText('tag is already selected')).toBeTruthy();
      expect(screen.getAllByRole('button', { name: /^Remove/, hidden: true })).toHaveLength(1);
      expect(input.value).toBe('tag');
    });

    it('rejects with validateTag and announces it', async () => {
      const { input } = tagSetup({ validateTag: (tag: string) => tag.includes('@') });
      enter(input, 'nope');
      expect(await screen.findByText('nope cannot be added')).toBeTruthy();
      enter(input, 'a@b.c');
      await screen.findByRole('button', { name: 'Remove a@b.c', hidden: true });
    });

    it('selects the option a typed label names instead of minting a tag, but not a disabled one', async () => {
      const onValueChange = vi.fn();
      const { input } = tagSetup({ onValueChange });
      enter(input, 'apple');
      await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(['apple']));
      enter(input, 'pear');
      expect(await screen.findByText('pear cannot be added')).toBeTruthy();
      expect(onValueChange).toHaveBeenCalledTimes(1);
    });

    it('respects maxSelected', async () => {
      const { input } = tagSetup({ maxSelected: 1, defaultValue: ['a'] });
      enter(input, 'b');
      expect(await screen.findByText('b cannot be added')).toBeTruthy();
    });

    it('splits pasted text and reports skipped tags once', async () => {
      const { input } = tagSetup({ defaultValue: ['a'] });
      const notPrevented = fireEvent.paste(input, { clipboardData: { getData: () => 'a, b\nc' } });
      expect(notPrevented).toBe(false);
      await screen.findByRole('button', { name: 'Remove c', hidden: true });
      expect(screen.getByRole('button', { name: 'Remove b', hidden: true })).toBeTruthy();
      expect(await screen.findByText('2 added, 1 skipped, 3 selected')).toBeTruthy();
    });

    it('leaves a plain paste alone', () => {
      const { input } = tagSetup();
      expect(fireEvent.paste(input, { clipboardData: { getData: () => 'plain' } })).toBe(true);
    });

    it('ignores Enter while an IME composition is active', () => {
      const { input } = tagSetup();
      type(baseName, input, 'かな');
      expect(fireEvent.keyDown(input, { key: 'Enter', isComposing: true, keyCode: 229 })).toBe(
        true
      );
      expect(screen.queryByRole('button', { name: /^Remove/, hidden: true })).toBeNull();
    });

    it('lets Backspace remove the last tag', async () => {
      const { input } = tagSetup({ defaultValue: ['x'] });
      fireEvent.keyDown(input, { key: 'Backspace' });
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Remove x', hidden: true })).toBeNull()
      );
    });

    it('prefers the active Create row over adding a tag when both modes are on', async () => {
      const onCreate = vi.fn((query: string): Created => ({ value: `id-${query}`, label: query }));
      const { input } = tagSetup({ onCreate });
      type(baseName, input, 'both');
      await screen.findByRole('option', { name: 'Create "both"' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBeTruthy());
      fireEvent.keyDown(input, { key: 'Enter' });
      await screen.findByRole('button', { name: 'Remove both', hidden: true });
      expect(onCreate).toHaveBeenCalledTimes(1);
    });

    it('without an active option, adds a tag even when Create is offered', async () => {
      const onCreate = vi.fn();
      const { input } = tagSetup({ onCreate });
      enter(input, 'both');
      await screen.findByRole('button', { name: 'Remove both', hidden: true });
      expect(onCreate).not.toHaveBeenCalled();
    });
  });

  describe('trigger presentation', () => {
    function Trigger(props: Record<string, unknown>) {
      return (
        <A.MultiSelectRoot
          presentation="trigger"
          options={options}
          onCreate={(query: string) => ({ value: query.toLowerCase(), label: query })}
          {...(props as object)}
        >
          <A.MultiSelectTrigger>
            <A.MultiSelectValue />
          </A.MultiSelectTrigger>
          <A.MultiSelectContent>
            <A.MultiSelectSearch />
            <A.MultiSelectEmpty />
            <A.MultiSelectList>
              {(option) => <A.MultiSelectItem key={option.value} option={option} />}
            </A.MultiSelectList>
          </A.MultiSelectContent>
        </A.MultiSelectRoot>
      );
    }
    const openTrigger = async () => {
      const trigger = screen.getByRole(baseName === 'aria' ? 'button' : 'combobox');
      fireEvent.click(trigger);
      const search = (await screen.findByPlaceholderText('Search options')) as HTMLInputElement;
      return search;
    };

    it('creates from the search box with a click', async () => {
      render(<Trigger />);
      const search = await openTrigger();
      type(baseName, search, 'Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      expect(await screen.findByText('Plum created, 1 selected')).toBeTruthy();
    });

    it('shows consumer options when filter is false', async () => {
      render(<Trigger filter={false} onCreate={undefined} />);
      const search = await openTrigger();
      type(baseName, search, 'zzz');
      expect(await screen.findByRole('option', { name: 'Apple' })).toBeTruthy();
    });
  });

  describe('forms', () => {
    it('submits created values and tags as repeated entries without the Create sentinel', async () => {
      let data: FormDataEntryValue[] = [];
      render(
        <form
          aria-label="f"
          onSubmit={(event) => {
            event.preventDefault();
            data = new FormData(event.currentTarget).getAll('food');
          }}
        >
          <A.MultiSelect
            name="food"
            options={options}
            aria-label="Food"
            onCreate={(query) => ({ value: `id-${query}`, label: query })}
            freeTags
          />
          <button type="submit">Send</button>
        </form>
      );
      const input = screen.getByRole('combobox', { name: 'Food' }) as HTMLInputElement;
      focus(input);
      type(baseName, input, 'Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
      type(baseName, input, 'free');
      fireEvent.keyDown(input, { key: 'Enter' });
      await screen.findByRole('button', { name: 'Remove free', hidden: true });
      // Enter with no text is not consumed, so it can submit.
      // React Aria's own combobox handler prevents Enter, so only Base UI and Radix can be asserted.
      const emptyEnter = fireEvent.keyDown(input, { key: 'Enter' });
      expect(baseName === 'aria' || emptyEnter).toBe(true);
      await act(async () => input.form!.requestSubmit());
      expect(data).toEqual(['id-Plum', 'free']);
    });
  });
});

describe('free tags typing', () => {
  it('rejects freeTags with a trigger presentation and non-string values at compile time', () => {
    const check = () => [
      // @ts-expect-error trigger presentation does not support freeTags
      <Base.MultiSelectRoot key="a" presentation="trigger" options={[]} freeTags>
        {null}
      </Base.MultiSelectRoot>,
      // @ts-expect-error numeric values cannot hold free tags
      <Base.MultiSelectRoot key="b" options={[{ value: 1, label: 'One' }]} freeTags>
        {null}
      </Base.MultiSelectRoot>,
    ];
    expect(check).toBeTypeOf('function');
  });
});
