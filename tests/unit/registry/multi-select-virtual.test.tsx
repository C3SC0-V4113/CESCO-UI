import {
  Field as FormischField,
  Form as FormischForm,
  useForm as useFormisch,
} from '@formisch/react';
import { useForm as useTanStack } from '@tanstack/react-form';
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useCallback, useState } from 'react';
import { Dialog, Modal } from 'react-aria-components';
import { Controller, useForm as useReactHookForm } from 'react-hook-form';
import * as v from 'valibot';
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
let observed = 0;
const resizeCallbacks: ResizeObserverCallback[] = [];
beforeEach(() => {
  observers.length = 0;
  observed = 0;
  resizeCallbacks.length = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        observers.push(this);
      }
      observe() {
        observed += 1;
      }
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
afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.style.fontSize = '';
});

const reachEnd = (baseName: string, loaded = PAGE, isVirtual = true) => {
  if (baseName === 'aria' || !isVirtual)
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
  /** Use the plain list instead of the virtual one. */
  plain?: BooleanProp;
  extra?: Record<string, unknown>;
  /** Called with every option the row renderer is asked to render. */
  onRow?: (option: { value: string | number; label: string }) => void;
  /** Text the row renderers close over, to see that a changed closure reaches mounted rows. */
  caption?: string;
  /** Pass a new row renderer on every render, like an inline arrow function. */
  inline?: BooleanProp;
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
  plain,
  extra,
  onRow,
  caption,
  inline,
}: CaseProps) {
  const A = api;
  // A renderer that only changes with its inputs, like a consumer that cares about large lists.
  const render = useCallback(
    (option: { value: string | number; label: string }) => {
      onRow?.(option);
      return (
        <A.MultiSelectItem key={option.value} option={option}>
          {caption ? `${caption} ${option.label}` : undefined}
        </A.MultiSelectItem>
      );
    },
    [A, onRow, caption]
  );
  const inlineRender = (option: { value: string | number; label: string }) => render(option);
  const selectAll = useCallback(
    (item: { value: string | number; label: string }) => (
      <A.MultiSelectSelectAll item={item}>{`${caption} all`}</A.MultiSelectSelectAll>
    ),
    [A, caption]
  );
  const virtual = (
    <>
      {plain ? (
        <A.MultiSelectList
          hasSelectAll={hasSelectAll}
          selectAllItem={caption ? selectAll : undefined}
        >
          {inline ? inlineRender : render}
        </A.MultiSelectList>
      ) : (
        <A.MultiSelectVirtualList
          hasSelectAll={hasSelectAll}
          selectAllItem={caption ? selectAll : undefined}
        >
          {inline ? inlineRender : render}
        </A.MultiSelectVirtualList>
      )}
      {onLoadMore && (
        <A.MultiSelectLoadMore
          hasMore={hasMore ?? false}
          loading={loadingMore}
          error={loadError}
          total={total}
          onLoadMore={onLoadMore}
        />
      )}
    </>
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
        }, 1300);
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

  it('uses the server total as the set size when it is known (React Aria counts loaded rows)', async () => {
    await openList({ options: pages(1), hasMore: true, total: 10_000, onLoadMore: vi.fn() });
    // Select all is not on here: the first row is Person 1 of 10,000.
    await waitFor(() =>
      expect(options()[0]!.getAttribute('aria-setsize')).toBe(baseName === 'aria' ? '50' : '10000')
    );
  });

  it('works in the trigger presentation too', async () => {
    await openList({ options: pages(100), presentation: 'trigger' });
    expect(options().length).toBeLessThan(60);
  });

  it.each([false, true])(
    'asks for the next page once per page when the end is reached (plain list: %s)',
    async (plain) => {
      const onAsk = vi.fn();
      render(<Paged api={A} onAsk={onAsk} plain={plain} />);
      const input = screen.getByRole('combobox', { name: 'People' });
      act(() => input.focus());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findAllByRole('option');
      expect(onAsk).not.toHaveBeenCalled();
      reachEnd(baseName, PAGE, !plain);
      reachEnd(baseName, PAGE, !plain);
      await waitFor(() => expect(onAsk).toHaveBeenCalledTimes(1));
      // A page that takes a while is announced once, then the number of options loaded.
      await waitFor(() => expect(pageStatus().textContent).toBe('Loading more…'));
      await waitFor(() => expect(pageStatus().textContent).toBe('100 options loaded'));
      reachEnd(baseName, 2 * PAGE, !plain);
      await waitFor(() => expect(onAsk).toHaveBeenCalledTimes(2));
    }
  );

  it('asks again for a new search whose first page looks like the one before', async () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(
      <Case api={A} options={pages(1)} hasMore onLoadMore={onLoadMore} extra={{ loading: false }} />
    );
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findAllByRole('option');
    reachEnd(baseName);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // A search starts (the options are replaced), answers with an identical first page.
    rerender(
      <Case api={A} options={pages(1)} hasMore onLoadMore={onLoadMore} extra={{ loading: true }} />
    );
    rerender(
      <Case api={A} options={pages(1)} hasMore onLoadMore={onLoadMore} extra={{ loading: false }} />
    );
    await screen.findAllByRole('option');
    reachEnd(baseName);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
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
    rerender(<Case api={A} options={pages(1)} hasMore={false} onLoadMore={onLoadMore} />);
    reachEnd(baseName);
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('shows a failed page as a Retry option that asks again and is not selected', async () => {
    const onLoadMore = vi.fn();
    const onValueChange = vi.fn();
    await openList({
      options: pages(1).slice(0, 5),
      hasMore: true,
      loadError: true,
      onLoadMore,
      extra: { onValueChange },
    });
    await waitFor(() => expect(pageStatus().textContent).toBe('Could not load more options'));
    const retry = await screen.findByRole('option', { name: 'Retry' });
    fireEvent.click(retry);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.skipIf(baseName === 'aria')(
    'observes the end of the plain list again when the search text changes with the same rows',
    async () => {
      const onLoadMore = vi.fn();
      const props = { options: pages(1), hasMore: true, onLoadMore, plain: true };
      const { rerender } = render(<Case api={A} {...props} />);
      const input = screen.getByRole('combobox', { name: 'People' });
      act(() => input.focus());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findAllByRole('option');
      const before = observed;
      // A sentinel still in view reports nothing new: a new search must observe it again.
      rerender(
        <Case api={A} {...props} extra={{ inputValue: 'x', onInputValueChange: () => {} }} />
      );
      await waitFor(() => expect(observed).toBeGreaterThan(before));
    }
  );

  it.each([false, true])(
    'does not ask for the same page again when the list is closed and opened (plain list: %s)',
    async (plain) => {
      const onLoadMore = vi.fn();
      const input = await openList({ options: pages(1), hasMore: true, onLoadMore, plain });
      reachEnd(baseName, PAGE, !plain);
      expect(onLoadMore).toHaveBeenCalledTimes(1);
      fireEvent.keyDown(input, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findAllByRole('option');
      reachEnd(baseName, PAGE, !plain);
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    }
  );

  it.each([{ loading: true }, { loadingMore: true }])(
    'offers no Retry while a search or a page is loading (%o)',
    async (busy) => {
      const onLoadMore = vi.fn();
      await openList({
        options: pages(1).slice(0, 5),
        hasMore: true,
        loadError: true,
        onLoadMore,
        loadingMore: 'loadingMore' in busy,
        extra: 'loading' in busy ? { loading: true } : undefined,
      });
      await screen.findAllByRole('option');
      expect(screen.queryByRole('option', { name: 'Retry' })).toBeNull();
    }
  );

  it('announces only pages that were asked for, never an empty page or the next search', async () => {
    const props = { api: A, hasMore: true, onLoadMore: vi.fn() };
    const { rerender } = render(<Case {...props} options={pages(1).slice(0, 15)} />);
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findAllByRole('option');
    expect(pageStatus().textContent).toBe('');
    rerender(<Case {...props} options={pages(1).slice(0, 15)} loadingMore />);
    // The page answers with no new options.
    rerender(<Case {...props} options={pages(1).slice(0, 15)} />);
    expect(pageStatus().textContent).toBe('');
    // A different search replaces the options. Nobody asked for a page.
    rerender(<Case {...props} options={pages(1).slice(0, 20)} />);
    expect(pageStatus().textContent).toBe('');
    // A real page is announced.
    rerender(<Case {...props} options={pages(1).slice(0, 20)} loadingMore />);
    rerender(<Case {...props} options={pages(1).slice(0, 30)} />);
    expect(pageStatus().textContent).toBe('30 options loaded');
  });

  it.each([false, true])(
    'shows what a changed row renderer renders, with the same options (plain list: %s)',
    async (plain) => {
      const list = pages(1).slice(0, 12);
      const props = { api: A, options: list, hasSelectAll: true, plain };
      const { rerender } = render(<Case {...props} caption="original" />);
      const input = screen.getByRole('combobox', { name: 'People' });
      act(() => input.focus());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findByRole('option', { name: 'original Person 1' });
      expect(screen.getByRole('option', { name: /original all/ })).toBeTruthy();
      rerender(<Case {...props} caption="updated" />);
      await screen.findByRole('option', { name: 'updated Person 1' });
      // The custom Select all row follows its renderer too.
      expect(screen.getByRole('option', { name: /updated all/ })).toBeTruthy();
      expect(screen.queryByRole('option', { name: 'original Person 1' })).toBeNull();
    }
  );

  it.each([false, true])(
    'shows what an inline row renderer renders, with the same options (plain list: %s)',
    async (plain) => {
      const props = { api: A, options: pages(1).slice(0, 12), plain, inline: true };
      const { rerender } = render(<Case {...props} caption="original" />);
      const input = screen.getByRole('combobox', { name: 'People' });
      act(() => input.focus());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await screen.findByRole('option', { name: 'original Person 1' });
      rerender(<Case {...props} caption="updated" />);
      expect(await screen.findByRole('option', { name: 'updated Person 1' })).toBeTruthy();
      expect(screen.queryByRole('option', { name: 'original Person 1' })).toBeNull();
    }
  );

  it('does not announce a page that a new search abandoned, and announces a repeated failure', async () => {
    const props = { api: A, hasMore: true, onLoadMore: vi.fn() };
    const fifteen = pages(1).slice(0, 15);
    const twenty = pages(1).slice(0, 20);
    const { rerender } = render(<Case {...props} options={fifteen} />);
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findAllByRole('option');
    // A continuation is pending when a new search takes over the options.
    rerender(<Case {...props} options={fifteen} loadingMore />);
    rerender(<Case {...props} options={fifteen} loadingMore extra={{ loading: true }} />);
    rerender(<Case {...props} options={twenty} />);
    expect(pageStatus().textContent).toBe('');
    // A failure, then a Retry that fails quickly again: each outcome is announced anew.
    rerender(<Case {...props} options={twenty} loadError />);
    expect(pageStatus().textContent).toBe('Could not load more options');
    rerender(<Case {...props} options={twenty} loadingMore />);
    expect(pageStatus().textContent).toBe('');
    rerender(<Case {...props} options={twenty} loadError />);
    expect(pageStatus().textContent).toBe('Could not load more options');
  });

  it('keeps the rows it rendered when only the page loading state changes', async () => {
    const seen: unknown[] = [];
    const list = pages(40);
    const props = {
      api: A,
      options: list,
      hasMore: true,
      onLoadMore: vi.fn(),
      onRow: (o: unknown) => seen.push(o),
    };
    const { rerender } = render(<Case {...props} />);
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findAllByRole('option');
    // The consumer gets its own option objects.
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((option) => list.includes(option as (typeof list)[number]))).toBe(true);
    seen.length = 0;
    rerender(<Case {...props} loadingMore />);
    await screen.findAllByRole('option');
    // React Aria caches rows by object: nothing is rendered again for a loading flag.
    expect(seen.length).toBeLessThanOrEqual(baseName === 'aria' ? 0 : 60);
  });

  it.skipIf(baseName === 'aria')(
    'follows the default text size while the list is open',
    async () => {
      await openList({ options: pages(2) });
      const row = () => options()[0]!.style.getPropertyValue('--row-size');
      expect(row()).toBe('32px');
      document.documentElement.style.fontSize = '32px';
      act(() => resizeCallbacks.forEach((callback) => callback([], {} as ResizeObserver)));
      await waitFor(() => expect(row()).toBe('64px'));
    }
  );

  it('leaves PageDown to the browser while the list is closed', async () => {
    render(<Case api={A} options={pages(1)} />);
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    expect(fireEvent.keyDown(input, { key: 'PageDown' })).toBe(true);
  });

  it('says that Select all only acts on the loaded options while more pages exist', async () => {
    await openList({
      options: pages(1).slice(0, 5),
      hasMore: true,
      hasSelectAll: true,
      onLoadMore: vi.fn(),
    });
    expect(await screen.findByRole('option', { name: 'Select all 5 loaded' })).toBeTruthy();
  });

  it('keeps the Select all row a top-level option when the options are grouped', async () => {
    render(
      <A.MultiSelectRoot
        options={pages(2).map((option, index) => ({ ...option, group: index < 50 ? 'A' : 'B' }))}
      >
        <A.MultiSelectChips>
          <A.MultiSelectChipList />
          <A.MultiSelectInput aria-label="People" />
        </A.MultiSelectChips>
        <A.MultiSelectContent>
          <A.MultiSelectVirtualList hasSelectAll>
            {(option) => <A.MultiSelectItem key={option.value} option={option} />}
          </A.MultiSelectVirtualList>
        </A.MultiSelectContent>
      </A.MultiSelectRoot>
    );
    const input = screen.getByRole('combobox', { name: 'People' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findByRole('option', { name: 'Select all' });
    // No hidden "Bulk actions" section that would still take a row of height.
    expect(screen.queryByRole('group', { name: 'Bulk actions' })).toBeNull();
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

    it('Formisch receives a plain array', async () => {
      const onSubmit = vi.fn();
      const schema = v.object({ people: v.array(v.string()) });
      function Host() {
        const f = useFormisch({ schema, initialInput: { people: [] as string[] } });
        return (
          <FormischForm of={f} onSubmit={onSubmit}>
            <FormischField of={f} path={['people']}>
              {(field) => <Inner value={field.input} set={field.onChange} />}
            </FormischField>
            <button type="submit">Send</button>
          </FormischForm>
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

describe('React Aria chips and other overlays', () => {
  it('hides the chips behind a modal opened while the list is closed', async () => {
    render(
      <>
        <Aria.MultiSelectRoot
          options={pages(1).slice(0, 5)}
          defaultValue={['p1', 'p2']}
          presentation="chips"
        >
          <Aria.MultiSelectChips>
            <Aria.MultiSelectChipList />
            <Aria.MultiSelectInput aria-label="People" />
          </Aria.MultiSelectChips>
        </Aria.MultiSelectRoot>
        <Modal isOpen>
          <Dialog aria-label="Other">
            <p>Dialog</p>
          </Dialog>
        </Modal>
      </>
    );
    await screen.findByRole('dialog');
    // Testing Library leaves out what is hidden from assistive technology.
    expect(screen.queryAllByRole('button', { name: /^Remove / })).toHaveLength(0);
    expect(screen.getAllByRole('button', { name: /^Remove /, hidden: true })).toHaveLength(2);
  });
});
