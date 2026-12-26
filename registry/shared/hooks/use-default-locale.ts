'use client';

import { useSyncExternalStore } from 'react';

/** The locale used while server rendering and during hydration, so both render the same markup. */
export const DEFAULT_SSR_LOCALE = 'en-US';

function subscribeToLanguage(notify: () => void) {
  window.addEventListener('languagechange', notify);
  return () => window.removeEventListener('languagechange', notify);
}
const getClientLocale = () => navigator.language || DEFAULT_SSR_LOCALE;
const getServerLocale = () => DEFAULT_SSR_LOCALE;

/** Runtime locale after hydration, `en-US` during server rendering and hydration. */
export function useDefaultLocale(): string {
  return useSyncExternalStore(subscribeToLanguage, getClientLocale, getServerLocale);
}
