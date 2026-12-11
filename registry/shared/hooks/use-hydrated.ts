'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Returns false during server rendering and the hydration render, then true.
 * Use it to hold back client-only UI or interaction until hydrated and avoid
 * hydration mismatches. It never re-renders again after hydration.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
