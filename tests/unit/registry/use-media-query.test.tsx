import { act, render, renderHook, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useMediaQuery, type UseMediaQueryOptions } from '@/registry/shared/hooks/use-media-query';

type Listener = () => void;
type MockList = { matches: boolean; listeners: Set<Listener>; adds: number; removes: number };

let lists: Map<string, MockList>;

function listFor(query: string): MockList {
  let list = lists.get(query);
  if (!list) {
    list = { matches: false, listeners: new Set(), adds: 0, removes: 0 };
    lists.set(query, list);
  }
  return list;
}

function setMatches(query: string, matches: boolean) {
  const list = listFor(query);
  list.matches = matches;
  act(() => list.listeners.forEach((listener) => listener()));
}

beforeEach(() => {
  lists = new Map();
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      const list = listFor(query);
      return {
        media: query,
        get matches() {
          return list.matches;
        },
        addEventListener: (_: string, listener: Listener) => {
          list.adds += 1;
          list.listeners.add(listener);
        },
        removeEventListener: (_: string, listener: Listener) => {
          list.removes += 1;
          list.listeners.delete(listener);
        },
      };
    })
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function Probe({ query, options }: { query: string; options?: UseMediaQueryOptions }) {
  const matches = useMediaQuery(query, options);
  return <span>{String(matches)}</span>;
}

describe('useMediaQuery', () => {
  it('returns the current match on the client', () => {
    listFor('(min-width: 768px)').matches = true;
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(true);
  });

  it('updates when the media query changes', () => {
    const query = '(prefers-reduced-motion: reduce)';
    const { result } = renderHook(() => useMediaQuery(query));
    expect(result.current).toBe(false);

    setMatches(query, true);
    expect(result.current).toBe(true);

    setMatches(query, false);
    expect(result.current).toBe(false);
  });

  it('resubscribes when the query changes and removes the old listener', () => {
    listFor('(min-width: 1024px)').matches = true;
    const { result, rerender } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: '(min-width: 640px)' },
    });
    expect(result.current).toBe(false);
    expect(listFor('(min-width: 640px)').listeners.size).toBe(1);

    rerender({ query: '(min-width: 1024px)' });
    expect(result.current).toBe(true);
    expect(listFor('(min-width: 640px)').listeners.size).toBe(0);
    expect(listFor('(min-width: 1024px)').listeners.size).toBe(1);
  });

  it('does not resubscribe when rerendering with the same query', () => {
    const query = '(pointer: coarse)';
    const list = listFor(query);
    const { rerender } = renderHook(() => useMediaQuery(query));
    expect(list.adds).toBe(1);
    expect(list.removes).toBe(0);

    rerender();
    rerender();
    expect(list.adds).toBe(1);
    expect(list.removes).toBe(0);
    expect(list.listeners.size).toBe(1);
  });

  it('does not resubscribe when only defaultValue changes', () => {
    const query = '(pointer: coarse)';
    const list = listFor(query);
    const { rerender } = renderHook(({ options }) => useMediaQuery(query, options), {
      initialProps: { options: { defaultValue: false } },
    });
    rerender({ options: { defaultValue: true } });
    expect(list.adds).toBe(1);
    expect(list.removes).toBe(0);
  });

  it.each([
    [undefined, false],
    [{ defaultValue: true }, true],
  ])('falls back to defaultValue on the client without matchMedia (%j)', (options, expected) => {
    vi.stubGlobal('matchMedia', undefined);
    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 768px)', options));
    expect(result.current).toBe(expected);
    unmount();
  });

  it('unsubscribes on unmount', () => {
    const { unmount } = renderHook(() => useMediaQuery('(pointer: coarse)'));
    unmount();
    expect(listFor('(pointer: coarse)').listeners.size).toBe(0);
  });

  it('renders defaultValue on the server', () => {
    listFor('(min-width: 768px)').matches = true;
    expect(renderToString(<Probe query="(min-width: 768px)" />)).toBe('<span>false</span>');
    expect(
      renderToString(<Probe query="(min-width: 768px)" options={{ defaultValue: true }} />)
    ).toBe('<span>true</span>');
  });

  it('renders on the client', () => {
    listFor('(min-width: 768px)').matches = true;
    render(<Probe query="(min-width: 768px)" />);
    expect(screen.getByText('true')).toBeTruthy();
  });
});
