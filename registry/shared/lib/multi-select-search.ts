import {
  createContext,
  useContext,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from 'react';

import type {
  MultiSelectGroupState,
  MultiSelectGroupStatus,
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
// Bulk rows ("Select all", a group toggle) are internal option rows like Create: they travel
// through each base's collection, are never part of the selection and never reach the form.
// Their value/key encodes what they act on, so no lookup table is needed.
export const BULK_KEY_PREFIX = 'multi-select-bulk:';
const BULK_VALUE_PREFIX = '\u0000' + BULK_KEY_PREFIX;
export type BulkTarget = { kind: 'all' } | { kind: 'group'; group: string };
export const bulkKey = (target: BulkTarget) =>
  target.kind === 'all'
    ? `${BULK_KEY_PREFIX}all`
    : `${BULK_KEY_PREFIX}group:${encodeURIComponent(target.group)}`;
export function parseBulkKey(key: string): BulkTarget | null {
  if (!key.startsWith(BULK_KEY_PREFIX)) return null;
  const rest = key.slice(BULK_KEY_PREFIX.length);
  if (rest === 'all') return { kind: 'all' };
  return rest.startsWith('group:')
    ? { kind: 'group', group: decodeURIComponent(rest.slice('group:'.length)) }
    : null;
}
export function makeBulkItem(
  target: BulkTarget,
  label: string
): MultiSelectOption<MultiSelectValue> {
  return { value: `\u0000${bulkKey(target)}`, label };
}
/** What a bulk row acts on, or null for any other item. */
export function bulkItemTarget(item: unknown): BulkTarget | null {
  if (typeof item !== 'object' || item === null || !('value' in item)) return null;
  const value = (item as { value: unknown }).value;
  return typeof value === 'string' && value.startsWith(BULK_VALUE_PREFIX)
    ? parseBulkKey(value.slice(1))
    : null;
}
export const isBulkItem = (item: unknown) => bulkItemTarget(item) !== null;
// The Retry row of a failed page is an internal option row too: it acts instead of being selected.
export const RETRY_KEY = 'multi-select-retry';
const RETRY_VALUE = `\u0000${RETRY_KEY}`;
export function makeRetryItem(label: string): MultiSelectOption<MultiSelectValue> {
  return { value: RETRY_VALUE, label };
}
export const isRetryItem = (item: unknown) =>
  typeof item === 'object' &&
  item !== null &&
  'value' in item &&
  (item as { value: unknown }).value === RETRY_VALUE;
/** A row that acts instead of being selected: Create, a bulk row or Retry. */
export const isActionItem = (item: unknown) =>
  isCreateItem(item) || isBulkItem(item) || isRetryItem(item);
/** The options a search leaves on screen. Consumer-owned options (`filter` false) are all visible. */
export function visibleOptions<O extends { label: string }>(
  options: readonly O[],
  query: string,
  filter: boolean,
  matches: (text: string, query: string) => boolean
): O[] {
  return filter ? options.filter((option) => matches(option.label, query)) : [...options];
}
const VisibleOptionsContext = createContext<readonly MultiSelectOption<MultiSelectValue>[]>([]);
export const VisibleOptionsProvider = VisibleOptionsContext.Provider;
export const useVisibleOptions = () => useContext(VisibleOptionsContext);
export interface MultiSelectBulkStatus extends MultiSelectGroupStatus {
  /** The selection limit is reached. */
  full: boolean;
  /** Pressing the row removes options: all are selected, or the limit is full and some are. */
  deselects: boolean;
  /** Nothing to act on, or the limit is full and nothing here is selected, so it would only add. */
  disabled: boolean;
}
/**
 * What a Select all or group toggle row over `items` shows and does. One definition for the
 * label, the action and the disabled state, so they cannot drift apart.
 */
export function bulkRowStatus(
  items: readonly MultiSelectOption<MultiSelectValue>[],
  value: readonly MultiSelectValue[],
  maxSelected: number | undefined
): MultiSelectBulkStatus {
  const current = new Set<MultiSelectValue>(value);
  const eligible = items.filter((option) => !option.disabled);
  const count = eligible.filter((option) => current.has(option.value)).length;
  const state: MultiSelectGroupState =
    eligible.length > 0 && count === eligible.length ? 'all' : count === 0 ? 'none' : 'some';
  const full = maxSelected !== undefined && value.length >= maxSelected;
  return {
    state,
    selected: count,
    total: eligible.length,
    full,
    deselects: state === 'all' || (full && count > 0),
    disabled: eligible.length === 0 || (full && count === 0),
  };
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

/** What a row of a windowed list needs from the list that positions it. */
export interface VirtualRow {
  index: number;
  top: number;
  size: number;
  /** Size of the set for `aria-setsize`: the known total, or -1 while more pages exist. */
  setSize: number;
}
const VirtualRowContext = createContext<VirtualRow | null>(null);
export const VirtualRowProvider = VirtualRowContext.Provider;
/**
 * Props a row of a windowed list spreads on its option: the index the primitive registers, the
 * absolute position (as CSS custom properties) and the set position for assistive technology.
 * Empty outside a virtual list.
 */
export function useVirtualRow() {
  const row = useContext(VirtualRowContext);
  if (!row) return {};
  return {
    index: row.index,
    'data-index': row.index,
    'aria-posinset': row.index + 1,
    'aria-setsize': row.setSize,
    className: 'absolute top-0 left-0 h-(--row-size) w-full translate-y-(--row-top)',
    style: {
      '--row-size': `${row.size}px`,
      '--row-top': `${row.top}px`,
    } as CSSProperties,
  };
}

/**
 * How much larger than 16px the root font size is. A virtual list measures its rows in px, so it
 * scales them with this to follow a larger default text size (WCAG 1.4.4).
 */
export function useRemScale() {
  return useSyncExternalStore(subscribeRootFontSize, rootScale, () => 1);
}
// A probe as wide as 1rem: it resizes when the default text size changes while the list is open.
const subscribeRootFontSize = (notify: () => void) => {
  if (typeof ResizeObserver === 'undefined') return () => {};
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.setAttribute('data-slot', 'multi-select-rem-probe');
  // A real rem, not a utility class: a theme may define its spacing unit in px.
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:1rem;height:1px;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const observer = new ResizeObserver(notify);
  observer.observe(probe);
  return () => {
    observer.disconnect();
    probe.remove();
  };
};
const rootScale = () => {
  const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return root > 0 ? root / 16 : 1;
};
