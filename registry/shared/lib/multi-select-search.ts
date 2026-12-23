import { createContext, useContext, type RefObject } from 'react';

import type {
  MultiSelectOption,
  MultiSelectValue,
} from '@/registry/shared/components/multi-select';

// The Create option travels through each base's collection as a regular item so arrow keys, the
// active descendant and pointer selection treat it like any option. It is internal: it never
// enters the selection, the form controls or the consumer's option list.
const createItems = new WeakMap<object, string>();
const CREATE_VALUE = '\u0000multi-select-create';
export const CREATE_KEY = 'multi-select-create';
export function makeCreateItem(label: string, query: string): MultiSelectOption<MultiSelectValue> {
  const item = { value: CREATE_VALUE, label };
  createItems.set(item, query);
  return item;
}
/** The raw search text a Create item was built for, or undefined for any other item. */
export function createItemQuery(item: unknown): string | undefined {
  return typeof item === 'object' && item !== null ? createItems.get(item) : undefined;
}
export function isCreateItem(item: unknown): boolean {
  return typeof item === 'object' && item !== null && createItems.has(item);
}
export const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const hasEnabledActiveOption = (input: HTMLInputElement) => {
  if (input.getAttribute('aria-expanded') !== 'true') return false;
  const id = input.getAttribute('aria-activedescendant');
  const element = id ? input.ownerDocument.getElementById(id) : null;
  return (
    element !== null &&
    element.getAttribute('aria-disabled') !== 'true' &&
    !element.hasAttribute('data-disabled') &&
    !element.hasAttribute('disabled')
  );
};

export interface MultiSelectSearchValue {
  query: string;
  onSearchChange: (value: string) => void;
  /** Counts the edits that went through onSearchChange, to tell whether the text moved on. */
  queryRevision: RefObject<number>;
}
const MultiSelectSearchContext = createContext<MultiSelectSearchValue | null>(null);
export const MultiSelectSearchProvider = MultiSelectSearchContext.Provider;
export function useMultiSelectSearch() {
  const context = useContext(MultiSelectSearchContext);
  if (!context) throw new Error('Multi-select search requires MultiSelectRoot');
  return context;
}
