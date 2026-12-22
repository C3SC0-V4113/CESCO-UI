'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type UseMediaQueryOptions = {
  /** Value returned while server rendering and during the hydration render. Defaults to false. */
  defaultValue?: boolean;
};

/**
 * Subscribes to a CSS media query and returns whether it currently matches.
 * Server rendering and the hydration render return `defaultValue` (false by default),
 * so markup never mismatches; the real value is applied right after hydration.
 */
export function useMediaQuery(
  query: string,
  { defaultValue = false }: UseMediaQueryOptions = {}
): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== 'function') return () => {};
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );
  const getSnapshot = useCallback(
    () =>
      typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : defaultValue,
    [query, defaultValue]
  );
  const getServerSnapshot = useCallback(() => defaultValue, [defaultValue]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
