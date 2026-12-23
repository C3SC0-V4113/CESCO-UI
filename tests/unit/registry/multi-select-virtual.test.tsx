import { useForm as useTanStack } from '@tanstack/react-form';
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Controller, useForm as useReactHookForm } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

configure({ asyncUtilTimeout: 4000 });

type Api = typeof Base;
type BooleanProp = boolean;
const PAGE = 50;
const page = (index: number) =>
  Array.from({ length: PAGE }, (_, offset) => {
    const id = index * PAGE + offset + 1;
    return { value: `p${id}`, label: `Person ${id}` };
  });
const pages = (count: number) => Array.from({ length: count }, (_, index) => page(index)).flat();

// jsdom has no layout: give the virtualizers a viewport and a observer that tests can fire.
const observers: { callback: IntersectionObserverCallback }[] = [];
beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        observers.push(this);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        const index = observers.indexOf(this);
        if (index >= 0) observers.splice(index, 1);
      }
      takeRecords() {
        return [];
      }
    }
  );
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(252);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(252);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(252);
});
afterEach(() => vi.unstubAllGlobals());

const reachEnd = (baseName: string, loaded = PAGE) => {
  if (baseName === 'aria')
    act(() => {
      for (const observer of [...observers])
        observer.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as never);
    });
  else {
    const scroller = screen
      .getAllByRole('presentation')
      .find((element) => element.dataset.slot === 'multi-select-virtual-scroller')!;
    // A browser clamps the position to the end of the content; jsdom does not.
    scroller.scrollTop = loaded * 32 - 252;
    fireEvent.scroll(scroller);
  }
};
const options = () => screen.queryAllByRole('option');
const live = () => screen.getAllByRole('status', { hidden: true })[0]!;
const pageStatus = () =>
  screen
    .getAllByRole('status', { hidden: true })
    .find((element) => element.dataset.slot === 'multi-select-load-status')!;
const chips = () =>
  screen
    .queryAllByRole('button', { name: /^Remove /, hidden: true })
    .map((button) => button.getAttribute('aria-label')!.replace('Remove ', ''));

interface CaseProps {
  api: Api;
  presentation?: 'chips' | 'trigger';
  options: { value: string; label: string }[];
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadingMore?: BooleanProp;
  loadError?: BooleanProp;
  total?: number;
  hasSelectAll?: boolean;
  extra?: Record<string, unknown>;
}
function Case({
  api,
  presentation = 'chips',
  options: list,
  onLoadMore,
  hasMore,
  loadingMore,
  loadError,
  total,
  hasSelectAll,
  extra,
}: CaseProps) {
  const A = api;
  const virtual = (
    <A.MultiSelectVirtualList
      hasSelectAll={hasSelectAll}
      hasMore={hasMore}
      loadingMore={loadingMore}
      loadError={loadError}
      onLoadMore={onLoadMore}
      total={total}
    >
      {(option) => <A.MultiSelectItem key={option.value} option={option} />}
    </A.MultiSelectVirtualList>
  );
  return (
    <A.MultiSelectRoot options={list} presentation={presentation} {...(extra as object)}>
      {presentation === 'trigger' ? (
        <>
          <A.MultiSelectTrigger aria-label="People">
            <A.MultiSelectValue />
          </A.MultiSelectTrigger>
          <A.MultiSelectContent>
            <A.MultiSelectSearch aria-label="Search people" />
            <A.MultiSelectEmpty />
            {virtual}
          </A.MultiSelectContent>
        </>
      ) : (
        <>
          <A.MultiSelectChips>
            <A.MultiSelectChipList />
            <A.MultiSelectInput aria-label="People" />
          </A.MultiSelectChips>
          <A.MultiSelectContent>
            <A.MultiSelectEmpty />
            {virtual}
          </A.MultiSelectContent>
        </>
      )}
    </A.MultiSelectRoot>
  );
}

// A paged source like a server: the parent appends a page when onLoadMore asks.
function Paged({ api, ...props }: Omit<CaseProps, 'options'> & { onAsk?: () => void }) {
  const [loaded, setLoaded] = useState(1);
  const [busy, setBusy] = useState(false);
  return (
    <Case
      api={api}
      {...props}
      options={pages(loaded)}
      hasMore={loaded < 20}
      loadingMore={busy}
      total={20 * PAGE}
      onLoadMore={() => {
        props.onAsk?.();
        setBusy(true);
        setTimeout(() => {
          setBusy(false);
          setLoaded((count) => count + 1);
        }, 300);
      }}
    />
  );
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('MultiSelectVirtualList %s', (baseName, api) => {
  const A = api as Api;
  const openList = async (props: Omit<CaseProps, 'api'>) => {
    render(<Case api={A} {...props} />);
    const control = (
      props.presentation === 'trigger'
        ? screen.getByRole(baseName === 'aria' ? 'button' : 'combobox', { name: /People/ })
        : screen.getByRole('combobox', { name: 'People' })
    ) as HTMLElement;
    if (props.presentation === 'trigger') fireEvent.click(control);
    else {
      act(() => control.focus());
      fireEvent.keyDown(control, { key: 'ArrowDown' });
    }
    await screen.findByRole('listbox');
    await screen.findAllByRole('option');
    return control;
  };

  it('renders a bounded number of options for a large list', async () => {
    await openList({ options: pages(200) });
    const count = options().length;
    expect(count).toBeGreaterThan(5);
    expect(count).toBeLessThan(60);
    // Every rendered option knows its place in the set.
    expect(options()[0]!.getAttribute('aria-posinset')).toBe('1');
    expect(options()[0]!.getAttribute('aria-setsize')).toBe(String(200 * PAGE));
  });

  it('works in the trigger presentation too', async () => {
    await openList({ options: pages(100), presentation: 'trigger' });
    expect(options().length).toBeLessThan(60);
  });

  it('asks for the next page once per page when the end is reached', async () => {
    const onAsk = vi.fn();
    render(<Paged api={A} onAsk={onAsk} />);
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findAllByRole('option');
    expect(onAsk).not.toHaveBeenCalled();
    reachEnd(baseName, PAGE);
    reachEnd(baseName, PAGE);
    await waitFor(() => expect(onAsk).toHaveBeenCalledTimes(1));
    // The loading row is shown and announced once.
    await waitFor(() => expect(pageStatus().textContent).toBe('Loading more…'));
    await waitFor(() => expect(pageStatus().textContent).toBe('100 options loaded'));
    reachEnd(baseName, 2 * PAGE);
    await waitFor(() => expect(onAsk).toHaveBeenCalledTimes(2));
  });

  it('never asks while a page is loading, after an error or without more pages', async () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(
      <Case api={A} options={pages(1)} hasMore loadingMore onLoadMore={onLoadMore} />
    );
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findAllByRole('option');
    reachEnd(baseName);
    expect(onLoadMore).not.toHaveBeenCalled();
    rerender(<Case api={A} options={pages(1)} hasMore loadError onLoadMore={onLoadMore} />);
    reachEnd(baseName);
    expect(onLoadMore).not.toHaveBeenCalled();
    // The error row has a Retry that asks again, even for the same page.
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(pageStatus().textContent).toBe('Could not load more options');
    rerender(<Case api={A} options={pages(1)} hasMore={false} onLoadMore={onLoadMore} />);
    reachEnd(baseName);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('keeps the labels of selected values that are not loaded or rendered', async () => {
    render(
      <Case
        api={A}
        options={pages(1)}
        extra={{
          defaultValue: ['p3', 'p9000'],
          valueOptions: [{ value: 'p9000', label: 'Person 9000' }],
        }}
      />
    );
    expect(chips()).toEqual(['Person 3', 'Person 9000']);
  });

  it('remembers a label after its page left the options', async () => {
    const view = render(
      <Case api={A} options={pages(1)} extra={{ defaultValue: ['p3'], filter: false }} />
    );
    expect(chips()).toEqual(['Person 3']);
    view.rerender(
      <Case
        api={A}
        options={[{ value: 'p77', label: 'Person 77' }]}
        extra={{ defaultValue: ['p3'], filter: false }}
      />
    );
    expect(chips()).toEqual(['Person 3']);
  });

  it('selects every loaded option, rendered or not, and announces the count once', async () => {
    const control = await openList({ options: pages(3), hasSelectAll: true });
    expect(options().length).toBeLessThan(60);
    fireEvent.click(await screen.findByRole('option', { name: 'Select all' }));
    await waitFor(() => expect(live().textContent).toBe('150 selected'));
    expect(control).toBeTruthy();
    expect(screen.getAllByText('150 selected')).toHaveLength(1);
    fireEvent.click(await screen.findByRole('option', { name: 'Deselect all' }));
    await waitFor(() => expect(live().textContent).toBe('0 selected'));
  });

  it('selects an option and keeps the value a plain array', async () => {
    const onValueChange = vi.fn();
    await openList({ options: pages(2), extra: { onValueChange } });
    fireEvent.click(await screen.findByRole('option', { name: 'Person 2' }));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['p2']));
  });

  describe('with form libraries', () => {
    const Inner = ({ value, set }: { value: string[]; set: (next: string[]) => void }) => (
      <Case
        api={A}
        options={pages(2)}
        hasSelectAll
        extra={{
          name: 'people',
          value,
          onValueChange: (next: (string | number)[]) => set(next as string[]),
        }}
      />
    );
    const selectAll = async () => {
      const input = screen.getByRole('combobox', { name: 'People' });
      act(() => input.focus());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.click(await screen.findByRole('option', { name: 'Select all' }));
      await waitFor(() => expect(chips()).toHaveLength(100));
    };

    it('react-hook-form receives a plain array', async () => {
      const onSubmit = vi.fn();
      function Host() {
        const f = useReactHookForm<{ people: string[] }>({ defaultValues: { people: [] } });
        return (
          <form onSubmit={(event) => void f.handleSubmit(onSubmit)(event)}>
            <Controller
              name="people"
              control={f.control}
              render={({ field }) => <Inner value={field.value} set={field.onChange} />}
            />
            <button type="submit">Send</button>
          </form>
        );
      }
      render(<Host />);
      await selectAll();
      fireEvent.click(screen.getByText('Send'));
      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      const sent = onSubmit.mock.calls[0]![0] as { people: string[] };
      expect(Array.isArray(sent.people)).toBe(true);
      expect(sent.people).toHaveLength(100);
      expect(sent.people[0]).toBe('p1');
    });

    it('TanStack Form receives a plain array', async () => {
      const onSubmit = vi.fn();
      function Host() {
        const f = useTanStack({
          defaultValues: { people: [] as string[] },
          onSubmit: ({ value }) => onSubmit(value),
        });
        return (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void f.handleSubmit();
            }}
          >
            <f.Field name="people">
              {(field) => (
                <Inner value={field.state.value} set={(next) => field.handleChange(next)} />
              )}
            </f.Field>
            <button type="submit">Send</button>
          </form>
        );
      }
      render(<Host />);
      await selectAll();
      fireEvent.click(screen.getByText('Send'));
      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      const sent = (onSubmit.mock.calls[0]![0] as { people: string[] }).people;
      expect(Array.isArray(sent)).toBe(true);
      expect(sent).toHaveLength(100);
    });
  });
});
