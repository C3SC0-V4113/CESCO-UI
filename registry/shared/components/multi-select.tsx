'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type Dispatch,
  type FormEvent as ReactFormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from 'react';

import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import {
  bulkItemTarget,
  bulkRowStatus,
  escapeRegExp,
  hasEnabledActiveOption,
  makeCreateItem,
  sameText,
  useMultiSelectSearch,
  useVisibleOptions,
} from '@/registry/shared/lib/multi-select-search';

export type MultiSelectValue = string | number;

export interface MultiSelectOption<T extends MultiSelectValue = string> {
  value: T;
  label: string;
  disabled?: BooleanProp;
  group?: string;
}

export interface MultiSelectLabels {
  placeholder: string;
  searchPlaceholder: string;
  empty: string;
  clear: string;
  loading: string;
  overflow: (count: number) => string;
  remove: (label: string) => string;
  selectedCount: (count: number) => string;
  optionSelected: (label: string, count: number) => string;
  optionRemoved: (label: string, count: number) => string;
  /** Visible text and accessible name of the Create option. */
  create: (query: string) => string;
  /** Announced after an option was created and selected. */
  created: (label: string, count: number) => string;
  /** Announced when `onCreate` rejected or returned nothing. */
  createFailed: (query: string) => string;
  /** Announced when `onCreate` succeeded but the selection was replaced or refused, so it was not added. */
  createDiscarded: (label: string) => string;
  /** Accessible name of the group that holds the Create option when options are grouped. */
  actions: string;
  /** Announced when a typed tag matches a selected value. */
  tagDuplicate: (tag: string) => string;
  /** Announced when a typed tag was rejected by `validateTag` or the selection limit. */
  tagInvalid: (tag: string) => string;
  /** Announced after several tags were pasted at once. */
  tagsAdded: (added: number, skipped: number, count: number) => string;
  /** The Select all row, while some visible option is not selected. */
  selectAll: string;
  /** The Select all row, once every visible option is selected. */
  deselectAll: string;
  /** A group toggle row, while some option of the group is not selected. */
  selectGroup: (group: string) => string;
  /** A group toggle row, once every option of the group is selected. */
  deselectGroup: (group: string) => string;
  /** Screen reader text of a partly selected group toggle. */
  groupProgress: (selected: number, total: number) => string;
  /** The Select all row while more pages can be loaded: it only acts on the options loaded so far. */
  selectAllLoaded: (count: number) => string;
  /** The Deselect all row while more pages can be loaded. */
  deselectAllLoaded: (count: number) => string;
  /** Accessible name of the group that holds the Select all row when options are grouped. */
  bulkActions: string;
  /** Visible text and announcement while the next page loads. */
  loadingMore: string;
  /** Announced when a page finished loading. Receives the number of options loaded so far. */
  loadedMore: (count: number) => string;
  /** Text of the row that shows a failed page load. */
  loadMoreFailed: string;
  /** Label of the button that loads the failed page again. */
  retry: string;
}

const defaultMultiSelectLabels: MultiSelectLabels = {
  placeholder: 'Select options',
  searchPlaceholder: 'Search options',
  empty: 'No results',
  clear: 'Clear selection',
  loading: 'Loading options',
  overflow: (count) => `+${count}`,
  remove: (label) => `Remove ${label}`,
  selectedCount: (count) => `${count} selected`,
  optionSelected: (label, count) => `${label} selected, ${count} selected`,
  optionRemoved: (label, count) => `${label} removed, ${count} selected`,
  create: (query) => `Create "${query}"`,
  created: (label, count) => `${label} created, ${count} selected`,
  createFailed: (query) => `Could not create "${query}"`,
  createDiscarded: (label) => `${label} was created but not added`,
  actions: 'Actions',
  tagDuplicate: (tag) => `${tag} is already selected`,
  tagInvalid: (tag) => `${tag} cannot be added`,
  tagsAdded: (added, skipped, count) =>
    `${added} added${skipped ? `, ${skipped} skipped` : ''}, ${count} selected`,
  selectAll: 'Select all',
  deselectAll: 'Deselect all',
  selectGroup: (group) => `Select ${group}`,
  deselectGroup: (group) => `Deselect ${group}`,
  groupProgress: (selected, total) => `${selected} of ${total} selected`,
  selectAllLoaded: (count) => `Select all ${count} loaded`,
  deselectAllLoaded: (count) => `Deselect all ${count} loaded`,
  bulkActions: 'Bulk actions',
  loadingMore: 'Loading more…',
  loadedMore: (count) => `${count} options loaded`,
  loadMoreFailed: 'Could not load more options',
  retry: 'Retry',
};

const emptyValues: readonly MultiSelectValue[] = [];
const emptyDelimiters: readonly string[] = [];
const emptyOptions: readonly MultiSelectOption<MultiSelectValue>[] = [];
const hasSameSelection = (
  current: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[]
) => current.length === next.length && current.every((item, index) => Object.is(item, next[index]));

// Same members, in any order: a parent may sort or normalize the value it echoes back.
const hasSameMembers = (
  current: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[]
) => {
  const currentSet = new Set(current);
  const nextSet = new Set(next);
  return currentSet.size === nextSet.size && [...currentSet].every((item) => nextSet.has(item));
};

function selectionMessage<T extends MultiSelectValue>(
  previous: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[],
  options: readonly MultiSelectOption<T>[],
  cache: ReadonlyMap<T, string>,
  labels: MultiSelectLabels
) {
  const previousSet = new Set(previous);
  const nextSet = new Set(next);
  const added = next.filter((item) => !previousSet.has(item));
  const removed = previous.filter((item) => !nextSet.has(item));
  if (added.length + removed.length !== 1) return null;
  const changed = added[0] ?? removed[0];
  const label =
    options.find((option) => Object.is(option.value, changed))?.label ??
    cache.get(changed as T) ??
    String(changed);
  return added.length
    ? labels.optionSelected(label, next.length)
    : labels.optionRemoved(label, next.length);
}

export type BooleanProp = boolean;
type Announcer = (
  previous: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[]
) => string | null;

type Presentation = 'chips' | 'trigger';
type CreatedOption<T extends MultiSelectValue> = MultiSelectOption<T> | null | undefined | void;

export interface MultiSelectBaseProps<T extends MultiSelectValue = string> {
  options: readonly MultiSelectOption<T>[];
  /**
   * Labels for selected values that are not in `options`, for example values restored from a form
   * or a server when only the first page is loaded. Labels of values that were loaded once are
   * remembered automatically while they stay selected.
   */
  valueOptions?: readonly MultiSelectOption<T>[];
  value?: readonly T[];
  defaultValue?: readonly T[];
  onValueChange?: (value: T[]) => void;
  labels?: Partial<MultiSelectLabels>;
  name?: string;
  disabled?: BooleanProp;
  invalid?: BooleanProp;
  maxSelected?: number;
  inputValue?: string;
  onInputValueChange?: (value: string) => void;
  /**
   * Keep the typed search text after an option is selected or deselected from the list.
   * By default the text is cleared. Base UI and Radix chips close the list after selecting from a filtered list
   * (Base UI's default); ArrowDown reopens it. Other presentations keep the list open. Removing a chip, Backspace and the clear
   * button do not directly clear the text. Base UI and Radix reset it when the popup closes.
   * @default false
   */
  keepSearchOnSelect?: BooleanProp;
  /**
   * Shows a visible loading row and announces it. Creating is unavailable while loading, so a stale
   * result is never taken as proof that nothing matches.
   */
  loading?: BooleanProp;
  /**
   * Filter the options by the search text inside the component. Set it to false when you own the
   * options, for example when they come from a server search.
   * @default true
   */
  filter?: BooleanProp;
  /**
   * Enables a "Create" option when the search text matches no label. Return the created option (its value
   * is selected and its label shown). Returning null or undefined cancels silently, for example when a
   * dialog was dismissed. A rejection is a failure: the text is kept and `labels.createFailed` is
   * announced. A pending create is dropped if the selection is replaced from outside, such as a form
   * library reset: call `cancelCreate` from an explicit reset to drop it silently, otherwise
   * `labels.createDiscarded` is announced.
   */
  onCreate?: (query: string) => CreatedOption<T> | Promise<CreatedOption<T>>;
  children: ReactNode;
}

/** Free tags: typed text becomes a value. Chips only, and only when `string` is a valid value. */
export interface MultiSelectFreeTagProps {
  freeTags?: BooleanProp;
  /** Extra keys that commit the typed text, for example `[',', ';']`. Enter always does. */
  tagDelimiters?: readonly string[];
  /** Return false to reject a tag. Rejections are announced. */
  validateTag?: (tag: string) => boolean;
}
export interface MultiSelectNoFreeTagProps {
  freeTags?: never;
  tagDelimiters?: never;
  validateTag?: never;
}
type FreeTagProps<T extends MultiSelectValue> = [string] extends [T]
  ? MultiSelectFreeTagProps
  : MultiSelectNoFreeTagProps;

export type MultiSelectRootProps<T extends MultiSelectValue = string> = MultiSelectBaseProps<T> &
  (
    | ({ presentation?: 'chips' } & FreeTagProps<T>)
    | ({ presentation: 'trigger' } & MultiSelectNoFreeTagProps)
  );

/** What the root implementation receives, after the public union was resolved. */
export type MultiSelectInternalProps<T extends MultiSelectValue = string> =
  MultiSelectBaseProps<T> & MultiSelectFreeTagProps & { presentation?: Presentation };

export type MultiSelectGroupState = 'all' | 'some' | 'none';
export interface MultiSelectGroupStatus {
  state: MultiSelectGroupState;
  /** Selected options among the eligible ones (enabled) of the group. */
  selected: number;
  /** Eligible (enabled) options of the group. */
  total: number;
}
export type { MultiSelectBulkStatus } from '@/registry/shared/lib/multi-select-search';
export interface MultiSelectBulkParts {
  selectAll: boolean;
  groupSelect: boolean;
}

interface MultiSelectContextValue {
  options: readonly MultiSelectOption<MultiSelectValue>[];
  value: readonly MultiSelectValue[];
  selectedOptions: readonly MultiSelectOption<MultiSelectValue>[];
  labels: MultiSelectLabels;
  disabled: boolean;
  invalid: boolean;
  maxSelected?: number;
  inputValue?: string;
  onInputValueChange?: (value: string) => void;
  keepSearchOnSelect: boolean;
  loading: boolean;
  filter: boolean;
  creatable: boolean;
  creating: boolean;
  freeTags: boolean;
  tagDelimiters: readonly string[];
  formResetting: RefObject<boolean>;
  /** Announces a message through the persistent live region. */
  announce: (message: string) => void;
  /** Runs `onCreate` for the query and selects the result once it is confirmed. */
  requestCreate: (query: string, onCommitted?: () => void) => void;
  /**
   * Drops a create that is still running, so its result is ignored. Call it from a form reset that
   * leaves the value unchanged, which cannot be told apart from no reset.
   */
  cancelCreate: () => void;
  /** Adds typed or pasted tags. Calls `onCommitted` once the selection was confirmed. */
  addTags: (tokens: readonly string[], onCommitted?: () => void) => void;
  /**
   * Selects every enabled option that is visible (passes the search, loaded) up to `maxSelected`.
   * Pass `items` to act on your own list. Announces the new count once. Returns true when it changed.
   */
  selectAll: (items?: readonly MultiSelectOption<MultiSelectValue>[]) => boolean;
  /** Clears the whole selection, free and created values included. Announces the count once. */
  clearAll: () => boolean;
  /**
   * Selects the enabled options of `items` that are not selected yet (up to `maxSelected`), or
   * deselects them when all are selected or the limit is full and some are. Announces the new count once. Returns true when it changed.
   */
  toggleGroup: (items: readonly MultiSelectOption<MultiSelectValue>[]) => boolean;
  /** Tri-state of `items`: all, some or none of the enabled options selected. */
  getGroupState: (items: readonly MultiSelectOption<MultiSelectValue>[]) => MultiSelectGroupStatus;
  /** Internal: the providers tell the root which options the search leaves visible. */
  setVisibleOptions: (items: readonly MultiSelectOption<MultiSelectValue>[]) => void;
  /** Internal: which bulk rows the list renders. */
  bulkParts: MultiSelectBulkParts;
  /** Claims the bulk rows for one mounted list. Returns the function that withdraws the claim. */
  registerBulkParts: (parts: MultiSelectBulkParts) => () => void;
  /** Internal: true while a virtual list is mounted, so the primitive knows rows are windowed. */
  virtualized: boolean;
  /** Internal: a virtual list claims virtualization. Returns the function that withdraws the claim. */
  registerVirtual: () => () => void;
  /** Internal: the paging state `MultiSelectLoadMore` registered, or null without one. */
  paging: MultiSelectPagingState | null;
  /** Internal: `MultiSelectLoadMore` registers its state. */
  setPaging: (paging: MultiSelectPagingState | null) => void;
  /** Internal: `MultiSelectLoadMore` registers its latest `onLoadMore`. */
  setLoadMoreHandler: (handler: (() => void) | undefined) => void;
  /** Asks for the next page unless a page or a search is loading. Retry uses it. */
  loadMore: () => void;
  /** True the first time a page is asked for; kept with the root across closing the list. */
  claimRequest: (key: string) => boolean;
  /** Counts the searches that took over the options: a page asked for before one is abandoned. */
  searchEpoch: number;
  /** Internal: scrolls a row of the mounted virtual list into view. */
  scrollToVirtualIndex: (index: number) => void;
  /** Index of the highlighted row of a virtual list, or -1. */
  virtualActive: number;
  setVirtualActive: (index: number) => void;
  /** Internal: the mounted virtual list says how to scroll one of its rows into view. */
  setVirtualScroller: (scroll: ((index: number) => void) | null) => void;
  setValue: (value: MultiSelectValue[]) => void;
  removeValue: (value: MultiSelectValue, restoreFocus?: boolean) => void;
  /** Applies a selection coming from the option list. Returns true when it changed. */
  commitSelection: (value: MultiSelectValue[], onCommitted?: () => void) => boolean;
}

const MultiSelectContext = createContext<MultiSelectContextValue | null>(null);

export function useMultiSelect() {
  const context = useContext(MultiSelectContext);
  if (!context) throw new Error('Multi-select parts must be inside MultiSelectRoot');
  return context;
}

// Internal: call once in each base provider, which owns the search state. Uncontrolled text lives here so the list selection path can
// clear it; controlled text is cleared through onInputValueChange, once per selection.
export function useMultiSelectSearchOwner() {
  const {
    inputValue,
    onInputValueChange,
    keepSearchOnSelect,
    commitSelection,
    creatable,
    loading,
    disabled,
    maxSelected,
    options,
    selectedOptions,
    value,
    labels,
    requestCreate,
  } = useMultiSelect();
  const [search, setSearch] = useState('');
  const [doneQuery, setDoneQuery] = useState<string | null>(null);
  const query = inputValue ?? search;
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });
  const queryRevision = useRef(0);
  // Set when a Create cleared the text: the primitive may still report its own clear when the list
  // finishes closing, which must not erase text typed or set since.
  const staleClearGuard = useRef(false);
  const onSearchChange = useCallback(
    (next: string) => {
      queryRevision.current += 1;
      if (inputValue === undefined) setSearch(next);
      setDoneQuery((done) => (done !== null && next.trim() !== done ? null : done));
      onInputValueChange?.(next);
    },
    [inputValue, onInputValueChange]
  );
  /**
   * Call right before the adapter closes the list after clearing the text. Until the close cycle
   * ends, the primitive's own clear is dropped when the text was set again meanwhile.
   */
  const armStaleClear = () => {
    staleClearGuard.current = true;
  };
  const disarmStaleClear = () => {
    staleClearGuard.current = false;
  };
  /** True for a primitive clear that only reports the close of a Create, after the text moved on. */
  const isStaleClear = (next: string, reason: string) => {
    const stale = staleClearGuard.current && next === '' && reason === 'input-clear';
    // Any other update ends the window in which a late clear can arrive.
    staleClearGuard.current = false;
    return stale && queryRef.current !== '';
  };
  // onCommitted receives the query text as it was when the option was picked.
  const selectFromList = (next: MultiSelectValue[], onCommitted?: (query: string) => void) => {
    return commitSelection(next, () => {
      if (!keepSearchOnSelect && query !== '') onSearchChange('');
      onCommitted?.(query);
    });
  };
  // The text the Create option offers, or null when none is offered. Matching is by label, ignoring
  // case, over every option and chip, so remote results never hide a match the user already holds.
  const trimmed = query.trim();
  const createQuery =
    creatable &&
    !loading &&
    !disabled &&
    trimmed !== '' &&
    doneQuery !== trimmed &&
    !(maxSelected !== undefined && value.length >= maxSelected) &&
    ![...options, ...selectedOptions].some((option) => sameText(option.label, trimmed))
      ? trimmed
      : null;
  const createLabel = createQuery === null ? null : labels.create(createQuery);
  // Stable while the text and the label are, so the list can keep its rows.
  const createItem = useMemo(
    () =>
      createQuery === null || createLabel === null
        ? null
        : makeCreateItem(createLabel, createQuery),
    [createQuery, createLabel]
  );
  // onCommitted receives whether the text was cleared (the user did not type meanwhile).
  const createFromList = (onCommitted?: (cleared: boolean) => void) => {
    if (createQuery === null) return;
    const activation = createQuery;
    requestCreate(activation, () => {
      const unchanged = queryRef.current.trim() === activation;
      const cleared = !keepSearchOnSelect && unchanged;
      if (cleared) onSearchChange('');
      else if (keepSearchOnSelect && unchanged) setDoneQuery(activation);
      onCommitted?.(cleared);
    });
  };
  return {
    query,
    onSearchChange,
    selectFromList,
    createQuery,
    createLabel,
    createItem,
    createFromList,
    queryRevision,
    isStaleClear,
    armStaleClear,
    disarmStaleClear,
  };
}

/** Keyboard and paste handlers for free tags, or null when free tags are off. */
export function useMultiSelectTagInput() {
  const { freeTags, tagDelimiters, addTags, keepSearchOnSelect, creating } = useMultiSelect();
  const { onSearchChange, queryRevision } = useMultiSelectSearch();
  if (!freeTags) return null;
  const commit = (tokens: readonly string[], rest = '') => {
    // The text as it stands once this event's own handlers ran. A controlled parent can confirm the
    // tags much later, and text edited since then must not be overwritten by the remainder.
    let settled: number | null = null;
    queueMicrotask(() => {
      settled = queryRevision.current;
    });
    addTags(tokens, () => {
      if (keepSearchOnSelect) return;
      // The input event reaches the library's own change handler after this one, so the text that
      // stays in the input is set once that has run.
      // Always deferred, also when nothing is left, or the library's handler would write the
      // delimiter back.
      queueMicrotask(() => {
        if (settled !== null && queryRevision.current !== settled) return;
        onSearchChange(rest);
      });
    });
  };
  const separators = [...tagDelimiters, '\n', '\r'];
  const pattern = new RegExp(separators.map(escapeRegExp).join('|'));
  return {
    /** Returns true when the key was consumed. */
    onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return false;
      if (event.altKey || event.ctrlKey || event.metaKey) return false;
      const isEnter = event.key === 'Enter';
      const isDelimiter = tagDelimiters.includes(event.key);
      if (!isEnter && !isDelimiter) return false;
      const input = event.currentTarget;
      // An enabled active option wins: Enter activates it, including Create.
      if (isEnter && hasEnabledActiveOption(input)) return false;
      if (input.value.trim() === '') {
        // An empty Enter keeps its default (it may submit the form); an empty delimiter is dropped.
        if (isEnter) return false;
        event.preventDefault();
        return true;
      }
      event.preventDefault();
      event.stopPropagation();
      // While a Create is running, the same text must not also become a tag.
      if (!creating) commit([input.value]);
      return true;
    },
    // Virtual keyboards report keydown as "Unidentified", so a typed delimiter only shows up in the
    // new value. Everything before it becomes a tag and the text after it stays in the input.
    onInput(event: ReactFormEvent<HTMLInputElement>) {
      const input = event.currentTarget;
      if ('isComposing' in event.nativeEvent && event.nativeEvent.isComposing) return;
      if (tagDelimiters.length === 0 || !tagDelimiters.some((d) => input.value.includes(d))) return;
      if (creating) return;
      const parts = input.value.split(pattern);
      const rest = parts.pop() ?? '';
      commit(parts, rest);
    },
    // The pasted text goes in at the caret, so what was already typed is kept.
    onPaste(event: ReactClipboardEvent<HTMLInputElement>) {
      const text = event.clipboardData.getData('text');
      if (!separators.some((separator) => text.includes(separator))) return;
      event.preventDefault();
      if (creating) return;
      const input = event.currentTarget;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      commit((input.value.slice(0, start) + text + input.value.slice(end)).split(pattern));
    },
  };
}

// A native reset restores each option to its defaultSelected state. React only sets
// option.selected, so defaultSelected mirrors the reset baseline on every commit, while
// option.selected is written only when the slot's current value changed. Commits that keep the
// selection therefore never overwrite what a native reset restored. A slot that mounts between a
// native reset and its restore commit starts from the current selection.
const slotKey = (current: MultiSelectValue | undefined) =>
  current === undefined ? 'empty' : `${typeof current}:${String(current)}`;
const writtenSlotKeys = new WeakMap<HTMLSelectElement, string>();
const syncFormSlot = (control: HTMLSelectElement | null, currentKey: string) => {
  if (!control) return;
  const write = writtenSlotKeys.get(control) !== currentKey;
  writtenSlotKeys.set(control, currentKey);
  for (const option of control.options) {
    option.defaultSelected = option.dataset.baseline === 'true';
    if (write) option.selected = option.dataset.current === 'true';
  }
};

// Tracks the native form's reset so the selection returns to defaultValue, and flags the reset while
// it happens so list callbacks that React Aria or Base UI fire during it are ignored.
function useFormReset(
  rootRef: RefObject<HTMLDivElement | null>,
  formResetting: RefObject<boolean>,
  onReset: () => void
) {
  const handleReset = useEffectEvent(onReset);
  useEffect(() => {
    const form = rootRef.current?.closest('form');
    if (!form) return;
    const disposed = { current: false };
    const captureListener = () => {
      formResetting.current = true;
      queueMicrotask(() => {
        if (disposed.current) return;
        formResetting.current = false;
      });
    };
    const listener = (event: Event) => {
      queueMicrotask(() => {
        if (disposed.current || event.defaultPrevented) return;
        handleReset();
      });
    };
    form.addEventListener('reset', captureListener, true);
    form.addEventListener('reset', listener);
    return () => {
      disposed.current = true;
      form.removeEventListener('reset', captureListener, true);
      form.removeEventListener('reset', listener);
    };
  }, [rootRef, formResetting]);
}

function FormSlots({
  name,
  isDisabled,
  slots,
}: {
  name: string;
  isDisabled: boolean;
  slots: readonly {
    current: MultiSelectValue | undefined;
    baseline: MultiSelectValue | undefined;
  }[];
}) {
  return (
    <>
      {slots.map(({ current, baseline }, index) => {
        const sameValue = current !== undefined && Object.is(current, baseline);
        return (
          <select
            // Slots are positional: slot i submits selection[i] now and baseline[i] after a
            // native reset, so FormData follows selection order and reset restores defaults.
            key={index}
            ref={(control) => syncFormSlot(control, slotKey(current))}
            multiple
            hidden
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            name={name}
            disabled={isDisabled}
            defaultValue={current === undefined ? [] : [String(current)]}
            data-slot="multi-select-form-control"
          >
            {current !== undefined && (
              <option
                key="current"
                value={String(current)}
                data-current="true"
                data-baseline={sameValue ? 'true' : 'false'}
              />
            )}
            {baseline !== undefined && !sameValue && (
              <option
                key="baseline"
                value={String(baseline)}
                data-current="false"
                data-baseline="true"
              />
            )}
          </select>
        );
      })}
    </>
  );
}

interface CreateAndTagsArgs<T extends MultiSelectValue> {
  applyValue: (
    next: MultiSelectValue[],
    announce?: boolean | Announcer,
    onCommitted?: () => void
  ) => MultiSelectValue[] | null;
  selected: readonly MultiSelectValue[];
  options: readonly MultiSelectOption<T>[];
  disabled: boolean;
  maxSelected: number | undefined;
  onCreate: MultiSelectBaseProps<T>['onCreate'];
  labels: MultiSelectLabels;
  announce: (message: string) => void;
  labelLookup: ReadonlyMap<MultiSelectValue, string>;
  validateTag: ((tag: string) => boolean) | undefined;
  setExtraLabels: Dispatch<SetStateAction<ReadonlyMap<MultiSelectValue, string>>>;
  /** The selection this root last proposed. A different one arriving means it changed from outside. */
  proposedRef: RefObject<readonly MultiSelectValue[] | null>;
}

// Creating an option and adding free tags. Both resolve against the state at the time they finish
// (a latest-props ref), so a reset, an unmount or a removed chip during an async onCreate is respected.
function useCreateAndTags<T extends MultiSelectValue>(args: CreateAndTagsArgs<T>) {
  const { announce, setExtraLabels, proposedRef } = args;
  const operation = useRef(0);
  const creatingRef = useRef(false);
  const [creating, setCreating] = useState(false);
  const latest = useRef(args);
  useEffect(() => {
    latest.current = args;
  });
  useEffect(
    () => () => {
      // Invalidate a create that is still pending when the root unmounts.
      operation.current += 1;
    },
    []
  );
  const cancelCreate = useCallback(() => {
    operation.current += 1;
    creatingRef.current = false;
    setCreating(false);
  }, []);
  const requestCreate = useCallback(
    (query: string, onCommitted?: () => void) => {
      const start = latest.current;
      if (!start.onCreate || start.disabled || creatingRef.current) return;
      const id = ++operation.current;
      // Selections this root proposes from now on are its own; anything else is an outside change.
      const baseline = start.selected;
      proposedRef.current = null;
      creatingRef.current = true;
      setCreating(true);
      const finish = (created: CreatedOption<T>, failed: boolean) => {
        // Resolve against the state of now: the root may have reset, unmounted or changed meanwhile.
        if (id !== operation.current) return;
        creatingRef.current = false;
        setCreating(false);
        const now = latest.current;
        const fail = () => announce(now.labels.createFailed(query));
        // A rejection is a failure. null or undefined is a deliberate cancel: nothing is announced.
        if (failed) return fail();
        if (!created) return;
        const option = created as MultiSelectOption<T>;
        // The result was valid but cannot be added: tell the user, so they do not create it twice.
        const discard = () => announce(now.labels.createDiscarded(option.label));
        // A selection that is neither what the root proposed nor where it started (a form library
        // reset, a parent replacing the value) invalidates the create. A parent that refused or
        // sorted an unrelated change still matches one of the two, so the create goes ahead.
        const known = [baseline, proposedRef.current ?? baseline];
        if (!known.some((value) => hasSameMembers(now.selected, value))) return discard();
        if (now.disabled) return discard();
        if (now.selected.some((item) => Object.is(item, option.value))) return onCommitted?.();
        // The label is remembered while a controlled parent may still accept the value later.
        setExtraLabels((map) => {
          const next = new Map<MultiSelectValue, string>();
          const current = new Set(now.selected);
          for (const [key, label] of map) if (current.has(key)) next.set(key, label);
          return next.set(option.value, option.label);
        });
        const committed = now.applyValue(
          [...now.selected, option.value],
          (_previous, after) => now.labels.created(option.label, after.length),
          onCommitted
        );
        if (committed === null) discard();
      };
      Promise.resolve()
        .then(() => start.onCreate?.(query))
        .then(
          (created) => finish(created, false),
          () => finish(null, true)
        );
    },
    [announce, proposedRef, setExtraLabels]
  );
  const addTags = useCallback(
    (tokens: readonly string[], onCommitted?: () => void) => {
      const now = latest.current;
      const byValue = new Map<MultiSelectValue, string>(
        now.options.map((option) => [option.value, option.label])
      );
      const byLabel = new Map(
        now.options.map((option) => [option.label.trim().toLowerCase(), option])
      );
      const taken = new Set<string>(now.selected.map((item) => String(item).toLowerCase()));
      for (const item of now.selected) {
        const label = now.labelLookup.get(item) ?? byValue.get(item);
        if (label !== undefined) taken.add(label.toLowerCase());
      }
      const accepted: MultiSelectValue[] = [];
      let skipped = 0;
      let lastSkip: { reason: 'duplicate' | 'invalid'; tag: string } | null = null;
      const skip = (reason: 'duplicate' | 'invalid', tag: string) => {
        skipped += 1;
        lastSkip = { reason, tag };
      };
      for (const raw of tokens) {
        const tag = raw.trim();
        if (tag === '') continue;
        const key = tag.toLowerCase();
        const full =
          now.maxSelected !== undefined && now.selected.length + accepted.length >= now.maxSelected;
        const match = byLabel.get(key);
        if (taken.has(key) || (match && taken.has(String(match.value).toLowerCase())))
          skip('duplicate', tag);
        else if (full || match?.disabled || (!match && now.validateTag && !now.validateTag(tag)))
          skip('invalid', tag);
        else {
          // A typed label that names an option selects that option instead of minting a tag.
          const chosen = match ? match.value : tag;
          accepted.push(chosen);
          taken.add(key);
          taken.add(String(chosen).toLowerCase());
        }
      }
      if (accepted.length === 0) {
        const reason = lastSkip as { reason: 'duplicate' | 'invalid'; tag: string } | null;
        if (reason)
          announce(
            reason.reason === 'duplicate'
              ? now.labels.tagDuplicate(reason.tag)
              : now.labels.tagInvalid(reason.tag)
          );
        return;
      }
      const single = accepted.length === 1 && skipped === 0;
      now.applyValue(
        [...now.selected, ...accepted],
        single
          ? true
          : (_previous, after) => now.labels.tagsAdded(accepted.length, skipped, after.length),
        onCommitted
      );
    },
    [announce]
  );
  return { creating, requestCreate, addTags, cancelCreate };
}

// Remembers the labels of selected values while they are missing from `options` (a server search
// that moved on, a value restored by a form), then maps the selection to option objects.
function useSelectedOptions<T extends MultiSelectValue>(
  options: readonly MultiSelectOption<T>[],
  defaultValue: readonly T[],
  selected: readonly T[],
  extraLabels: ReadonlyMap<MultiSelectValue, string>,
  valueOptions: readonly MultiSelectOption<MultiSelectValue>[]
) {
  const [selectedOptionCache, setSelectedOptionCache] = useState<ReadonlyMap<T, string>>(
    () => new Map()
  );
  const rememberedValues = new Set<T>([...defaultValue, ...selected]);
  const nextSelectedOptionCache = new Map(selectedOptionCache);
  for (const key of nextSelectedOptionCache.keys()) {
    if (!rememberedValues.has(key)) nextSelectedOptionCache.delete(key);
  }
  for (const option of options) {
    if (rememberedValues.has(option.value)) {
      nextSelectedOptionCache.set(option.value, option.label);
    }
  }
  if (
    nextSelectedOptionCache.size !== selectedOptionCache.size ||
    [...nextSelectedOptionCache].some(([key, label]) => selectedOptionCache.get(key) !== label)
  ) {
    setSelectedOptionCache(nextSelectedOptionCache);
  }
  const optionByValue = new Map<MultiSelectValue, MultiSelectOption<MultiSelectValue>>();
  for (const option of options)
    if (!optionByValue.has(option.value)) optionByValue.set(option.value, option);
  const valueLabels = new Map(valueOptions.map((option) => [option.value, option.label]));
  const selectedOptions: MultiSelectOption<MultiSelectValue>[] = selected.map(
    (item) =>
      optionByValue.get(item) ?? {
        value: item,
        label:
          nextSelectedOptionCache.get(item) ??
          extraLabels.get(item) ??
          valueLabels.get(item) ??
          String(item),
      }
  );
  return { selectedOptionCache, selectedOptions };
}

// The bulk helpers: select the visible options, toggle a group, clear everything. Each change is one
// selection update with one announcement.
function useBulkActions(args: {
  options: readonly MultiSelectOption<MultiSelectValue>[];
  selected: readonly MultiSelectValue[];
  applyValue: (next: MultiSelectValue[], announcer: Announcer) => MultiSelectValue[] | null;
  disabled: boolean;
  loading: boolean;
  maxSelected: number | undefined;
  labels: MultiSelectLabels;
}) {
  const {
    options,
    selected,
    applyValue,
    disabled,
    loading,
    maxSelected,
    labels: mergedLabels,
  } = args;
  const visibleRef = useRef<readonly MultiSelectOption<MultiSelectValue>[]>(options);
  const setVisibleOptions = useCallback((items: readonly MultiSelectOption<MultiSelectValue>[]) => {
    visibleRef.current = items;
  }, []);
  const [bulkParts, setBulkParts] = useState<MultiSelectBulkParts>({
    selectAll: false,
    groupSelect: false,
  });
  // Each mounted list claims its rows. React Aria keeps a hidden copy of the children mounted, so
  // a claim is per instance and withdrawing one never removes another's.
  const bulkClaims = useRef(new Map<symbol, MultiSelectBulkParts>());
  const registerBulkParts = useCallback((parts: MultiSelectBulkParts) => {
    const id = Symbol('bulk-parts');
    const sync = () => {
      const claims = [...bulkClaims.current.values()];
      const next = {
        selectAll: claims.some((claim) => claim.selectAll),
        groupSelect: claims.some((claim) => claim.groupSelect),
      };
      setBulkParts((current) =>
        next.selectAll === current.selectAll && next.groupSelect === current.groupSelect
          ? current
          : next
      );
    };
    bulkClaims.current.set(id, parts);
    sync();
    return () => {
      bulkClaims.current.delete(id);
      sync();
    };
  }, []);
  const getGroupState = useCallback(
    (items: readonly MultiSelectOption<MultiSelectValue>[]): MultiSelectGroupStatus => {
      const { state, selected: count, total } = bulkRowStatus(items, selected, maxSelected);
      return { state, selected: count, total };
    },
    [selected, maxSelected]
  );
  const toggleItems = useCallback(
    (items: readonly MultiSelectOption<MultiSelectValue>[], select: boolean) => {
      if (loading || disabled) return false;
      // One message for a whole bulk change, never one per option.
      const announceBulk: Announcer = (_previous, next) => mergedLabels.selectedCount(next.length);
      const eligible = items.filter((option) => !option.disabled);
      if (!select) {
        const drop = new Set(eligible.map((option) => option.value));
        return (
          applyValue(
            selected.filter((item) => !drop.has(item)),
            announceBulk
          ) !== null
        );
      }
      const current = new Set<MultiSelectValue>(selected);
      const room =
        maxSelected === undefined ? Infinity : Math.max(0, maxSelected - selected.length);
      const added = new Set<MultiSelectValue>();
      for (const option of eligible) {
        if (added.size >= room) break;
        if (!current.has(option.value) && !added.has(option.value)) added.add(option.value);
      }
      return added.size > 0 && applyValue([...selected, ...added], announceBulk) !== null;
    },
    [applyValue, disabled, loading, maxSelected, mergedLabels, selected]
  );
  const selectAll = useCallback(
    (items?: readonly MultiSelectOption<MultiSelectValue>[]) =>
      toggleItems(items ?? visibleRef.current, true),
    [toggleItems]
  );
  const toggleGroup = useCallback(
    (items: readonly MultiSelectOption<MultiSelectValue>[]) =>
      toggleItems(items, !bulkRowStatus(items, selected, maxSelected).deselects),
    [maxSelected, selected, toggleItems]
  );
  const clearAll = useCallback(() => {
    if (disabled) return false;
    return applyValue([], (_previous, next) => mergedLabels.selectedCount(next.length)) !== null;
  }, [applyValue, disabled, mergedLabels]);
  const virtual = useVirtualClaim();
  const pagingClaim = usePagingClaim(loading);
  return useMemo(
    () => ({
      selectAll,
      clearAll,
      toggleGroup,
      getGroupState,
      setVisibleOptions,
      bulkParts,
      registerBulkParts,
      ...virtual,
      ...pagingClaim,
    }),
    [
      selectAll,
      clearAll,
      toggleGroup,
      getGroupState,
      setVisibleOptions,
      bulkParts,
      registerBulkParts,
      virtual,
      pagingClaim,
    ]
  );
}

// A virtual list claims virtualization while it is mounted. The primitive adapters read `virtualized`
// to tell their combobox that rows are windowed, and `virtualScroll` to keep the highlighted row
// in view.
function useLabelLookup(
  valueOptions: readonly MultiSelectOption<MultiSelectValue>[],
  extraLabels: ReadonlyMap<MultiSelectValue, string>,
  selectedOptionCache: ReadonlyMap<MultiSelectValue, string>
) {
  return useMemo(
    () =>
      new Map<MultiSelectValue, string>([
        ...valueOptions.map((option): [MultiSelectValue, string] => [option.value, option.label]),
        ...extraLabels,
        ...selectedOptionCache,
      ]),
    [valueOptions, extraLabels, selectedOptionCache]
  );
}

function useVirtualClaim() {
  const [claims, setClaims] = useState(0);
  const scroller = useRef<((index: number) => void) | null>(null);
  const scrollToVirtualIndex = useCallback((index: number) => scroller.current?.(index), []);
  // The highlighted row stays mounted while it is scrolled out of the window.
  const [virtualActive, setVirtualActive] = useState(-1);
  const setVirtualScroller = useCallback((scroll: ((index: number) => void) | null) => {
    scroller.current = scroll;
  }, []);
  const registerVirtual = useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => count - 1);
  }, []);
  const virtualized = claims > 0;
  return useMemo(
    () => ({
      virtualized,
      registerVirtual,
      scrollToVirtualIndex,
      setVirtualScroller,
      virtualActive,
      setVirtualActive,
    }),
    [
      virtualized,
      registerVirtual,
      scrollToVirtualIndex,
      setVirtualScroller,
      virtualActive,
      setVirtualActive,
    ]
  );
}

export function MultiSelectRoot<T extends MultiSelectValue = string>({
  presentation = 'chips',
  freeTags: freeTagsProp = false,
  tagDelimiters = emptyDelimiters,
  validateTag,
  filter = true,
  onCreate,
  options,
  valueOptions = emptyOptions as readonly MultiSelectOption<T>[],
  value,
  defaultValue = emptyValues as readonly T[],
  onValueChange,
  labels,
  name,
  disabled = false,
  invalid = false,
  maxSelected,
  inputValue,
  onInputValueChange,
  keepSearchOnSelect = false,
  loading = false,
  children,
}: MultiSelectInternalProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const formResetting = useRef(false);
  const proposedRef = useRef<readonly MultiSelectValue[] | null>(null);
  const pendingAnnouncement = useRef<{
    previous: readonly MultiSelectValue[];
    expected: readonly MultiSelectValue[];
    onCommitted?: () => void;
    announcer?: Announcer;
  } | null>(null);
  const [extraLabels, setExtraLabels] = useState<ReadonlyMap<MultiSelectValue, string>>(
    () => new Map()
  );
  const [uncontrolled, setUncontrolled] = useState<readonly T[]>(defaultValue);
  const selected = value ?? uncontrolled;
  const { selectedOptionCache, selectedOptions } = useSelectedOptions(
    options,
    defaultValue,
    selected,
    extraLabels,
    valueOptions
  );
  const handleInputValueChange = useCallback(
    (next: string) => {
      onInputValueChange?.(next);
    },
    [onInputValueChange]
  );
  const freeTags = freeTagsProp && presentation !== 'trigger';
  const creatable = onCreate !== undefined;
  const baselineValues: readonly T[] = value ?? defaultValue;
  const formSlots = Array.from(
    { length: Math.max(selected.length, baselineValues.length) },
    (_, index) => ({ current: selected[index], baseline: baselineValues[index] })
  );
  const [announcement, setAnnouncement] = useState<{ id: number; message: string } | null>(null);
  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(null), 5000);
    return () => clearTimeout(timer);
  }, [announcement]);
  const mergedLabels = useMemo(() => ({ ...defaultMultiSelectLabels, ...labels }), [labels]);
  const announce = useCallback((message: string) => {
    setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
  }, []);
  const labelLookup = useLabelLookup(valueOptions, extraLabels, selectedOptionCache);

  const announceChange = useCallback(
    (
      previous: readonly MultiSelectValue[],
      next: readonly MultiSelectValue[],
      announcer?: Announcer
    ) => {
      const message = announcer
        ? announcer(previous, next)
        : selectionMessage(previous, next, options, labelLookup, mergedLabels);
      if (message === null) return;
      announce(message);
    },
    [announce, labelLookup, mergedLabels, options]
  );
  const announceCommitted = useEffectEvent(announceChange);
  useEffect(() => {
    const pending = pendingAnnouncement.current;
    if (!pending || hasSameMembers(selected, pending.previous)) return;
    pendingAnnouncement.current = null;
    if (!hasSameMembers(selected, pending.expected)) return;
    queueMicrotask(() => {
      announceCommitted(pending.previous, selected, pending.announcer);
      pending.onCommitted?.();
    });
  }, [selected]);
  const applyValue = useCallback(
    (
      next: MultiSelectValue[],
      shouldAnnounce: boolean | Announcer = false,
      onCommitted?: () => void
    ): MultiSelectValue[] | null => {
      const announcer = typeof shouldAnnounce === 'function' ? shouldAnnounce : undefined;
      if (disabled) return null;
      const unique = [...new Set(next)] as T[];
      const uniqueValues = new Set(unique);
      const selectedValues = new Set(selected);
      const typed = [
        ...selected.filter((item) => uniqueValues.has(item as T)),
        ...unique.filter((item) => !selectedValues.has(item)),
      ];
      if (maxSelected != null && typed.length > maxSelected && typed.length > selected.length)
        return null;
      if (hasSameSelection(selected, typed)) return null;
      pendingAnnouncement.current = null;
      proposedRef.current = typed;
      if (value === undefined) setUncontrolled(typed);
      else if (shouldAnnounce)
        pendingAnnouncement.current = {
          previous: selected,
          expected: typed,
          onCommitted,
          announcer,
        };
      onValueChange?.(typed);
      if (value === undefined && shouldAnnounce) {
        announceChange(selected, typed, announcer);
        onCommitted?.();
      }
      return typed;
    },
    [announceChange, disabled, maxSelected, onValueChange, selected, value]
  );
  const setValue = useCallback(
    (next: MultiSelectValue[]) => {
      pendingAnnouncement.current = null;
      applyValue(next);
    },
    [applyValue]
  );
  const commitSelection = useCallback(
    (next: MultiSelectValue[], onCommitted?: () => void) =>
      applyValue(next, true, onCommitted) !== null,
    [applyValue]
  );
  const { creating, requestCreate, addTags, cancelCreate } = useCreateAndTags({
    applyValue,
    selected,
    options,
    disabled,
    maxSelected,
    onCreate,
    labels: mergedLabels,
    announce,
    labelLookup,
    validateTag,
    setExtraLabels,
    proposedRef,
  });
  const bulk = useBulkActions({
    options,
    selected,
    applyValue,
    disabled,
    loading,
    maxSelected,
    labels: mergedLabels,
  });
  const handleReset = () => {
    pendingAnnouncement.current = null;
    // A create still running must not touch the restored selection.
    cancelCreate();
    const resetValue = [...defaultValue];
    if (hasSameSelection(selected, resetValue)) return;
    if (value === undefined) setUncontrolled(resetValue);
    else onValueChange?.(resetValue);
  };
  useFormReset(rootRef, formResetting, handleReset);
  const removeValue = useCallback(
    (removedValue: MultiSelectValue, restoreFocus = true) => {
      const index = selected.findIndex((item) => Object.is(item, removedValue));
      if (index < 0) return;
      const next = selected.filter((item) => !Object.is(item, removedValue));
      applyValue([...next], true);
      if (!restoreFocus) return;
      queueMicrotask(() => {
        const root = rootRef.current;
        if (!root) return;
        const nextFocusValue = next[index] ?? next[index - 1];
        if (nextFocusValue !== undefined) {
          const valueKey = `${typeof nextFocusValue}:${nextFocusValue}`;
          const removeButtons = root.querySelectorAll<HTMLButtonElement>(
            '[data-slot="combobox-chip-remove"]'
          );
          const nextButton = [...removeButtons].find(
            (button) => button.dataset.multiSelectValue === valueKey
          );
          if (nextButton) {
            nextButton.focus();
            return;
          }
        }
        const input = root.querySelector<HTMLInputElement>('[data-slot="multi-select-input"]');
        if (input) {
          input.focus();
          return;
        }
        root.querySelector<HTMLButtonElement>('[data-slot="multi-select-trigger"]')?.focus();
      });
    },
    [applyValue, selected]
  );
  const context = useMemo(
    () => ({
      options,
      value: selected,
      selectedOptions,
      labels: mergedLabels,
      disabled,
      invalid,
      maxSelected,
      inputValue,
      onInputValueChange: handleInputValueChange,
      keepSearchOnSelect,
      loading,
      filter,
      creatable,
      creating,
      freeTags,
      tagDelimiters,
      formResetting,
      announce,
      requestCreate,
      cancelCreate,
      addTags,
      ...bulk,
      setValue,
      removeValue,
      commitSelection,
    }),
    [
      options,
      selected,
      selectedOptions,
      mergedLabels,
      disabled,
      invalid,
      maxSelected,
      inputValue,
      handleInputValueChange,
      keepSearchOnSelect,
      loading,
      filter,
      creatable,
      creating,
      freeTags,
      tagDelimiters,
      formResetting,
      announce,
      requestCreate,
      cancelCreate,
      addTags,
      bulk,
      setValue,
      removeValue,
      commitSelection,
    ]
  );
  return (
    <MultiSelectContext.Provider value={context}>
      <div ref={rootRef} data-slot="multi-select-root">
        {name && <FormSlots name={name} isDisabled={disabled} slots={formSlots} />}
        {children}
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          // React Aria keeps live announcers visible when it hides content outside a popup.
          // Keep selection feedback polite; React Aria uses an assertive region for result counts.
          data-live-announcer="true"
          data-slot="multi-select-live-region"
        >
          {announcement && <span key={announcement.id}>{announcement.message}</span>}
        </span>
        {/* Loading has its own polite region, so it never replaces a selection, created or tag message. */}
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          data-live-announcer="true"
          data-slot="multi-select-loading-status"
        >
          {loading ? mergedLabels.loading : ''}
        </span>
      </div>
    </MultiSelectContext.Provider>
  );
}

/** Visible loading row for the popup. Decorative spinner; the announcement is made by the root. */
export function MultiSelectLoadingRow() {
  const { loading, labels } = useMultiSelect();
  if (!loading) return null;
  return (
    <div
      data-slot="multi-select-loading"
      className="flex w-full items-center justify-center gap-2 py-2 text-center text-sm text-muted-foreground"
    >
      <IconPlaceholder
        lucide="LoaderCircleIcon"
        tabler="IconLoader2"
        hugeicons="Loading03Icon"
        phosphor="SpinnerIcon"
        remixicon="RiLoader4Line"
        className="size-4 animate-spin motion-reduce:animate-none"
      />
      {labels.loading}
    </div>
  );
}

export interface MultiSelectBulkState {
  kind: 'all' | 'group';
  /** The group a group toggle acts on. */
  group?: string;
  /** Tri-state of the options the row acts on. */
  state: MultiSelectGroupState;
  selected: number;
  total: number;
  /** The accessible action text, for example "Select all" or "Deselect Fruits". */
  label: string;
}

/** State of a Select all or group toggle row, read from the options the search leaves visible. */
export function useBulkRow(item: MultiSelectOption<MultiSelectValue>) {
  const { labels, maxSelected, value, paging } = useMultiSelect();
  const visible = useVisibleOptions();
  const target = bulkItemTarget(item) ?? { kind: 'all' as const };
  const group = target.kind === 'group' ? target.group : undefined;
  const items = group === undefined ? visible : visible.filter((o) => (o.group ?? '') === group);
  const status = bulkRowStatus(items, value, maxSelected);
  const bulk: MultiSelectBulkState = {
    kind: target.kind,
    group,
    state: status.state,
    selected: status.selected,
    total: status.total,
    label:
      group === undefined
        ? paging?.hasMore
          ? status.deselects
            ? labels.deselectAllLoaded(status.total)
            : labels.selectAllLoaded(status.total)
          : status.deselects
            ? labels.deselectAll
            : labels.selectAll
        : status.deselects
          ? labels.deselectGroup(group)
          : labels.selectGroup(group),
  };
  return { bulk, disabled: status.disabled };
}

/** Default content of a bulk row: a tri-state box and the text. The box is decorative. */
export function MultiSelectBulkContent({ bulk }: { bulk: MultiSelectBulkState }) {
  const { labels } = useMultiSelect();
  return (
    <>
      <span
        aria-hidden="true"
        data-slot="multi-select-bulk-indicator"
        data-state={bulk.state}
        className="flex size-4 shrink-0 items-center justify-center rounded-sm border border-input text-primary-foreground data-[state=all]:border-primary data-[state=all]:bg-primary data-[state=some]:border-primary data-[state=some]:bg-primary"
      >
        {bulk.state === 'all' && (
          <IconPlaceholder
            lucide="CheckIcon"
            tabler="IconCheck"
            hugeicons="Tick02Icon"
            phosphor="CheckIcon"
            remixicon="RiCheckLine"
            className="size-3"
          />
        )}
        {bulk.state === 'some' && (
          <IconPlaceholder
            lucide="MinusIcon"
            tabler="IconMinus"
            hugeicons="MinusSignIcon"
            phosphor="MinusIcon"
            remixicon="RiSubtractLine"
            className="size-3"
          />
        )}
      </span>
      {bulk.group === undefined ? (
        <span className="min-w-0 truncate">{bulk.label}</span>
      ) : (
        <>
          <span aria-hidden="true" className="min-w-0 truncate font-medium">
            {bulk.group}
          </span>
          <span className="sr-only">{bulk.label}</span>
        </>
      )}
      {bulk.state === 'some' && (
        <span className="sr-only">{labels.groupProgress(bulk.selected, bulk.total)}</span>
      )}
      {bulk.group !== undefined && (
        <span aria-hidden="true" className="ml-auto text-xs text-muted-foreground tabular-nums">
          {bulk.selected}/{bulk.total}
        </span>
      )}
    </>
  );
}

/** What `MultiSelectLoadMore` tells the root about the next page. */
export interface MultiSelectPagingState {
  hasMore: BooleanProp;
  loading: BooleanProp;
  error: BooleanProp;
  /** Total number of options on the server, when known. */
  total?: number;
}

// `MultiSelectLoadMore` registers its state here, so the list of any base can read it.
function usePagingClaim(rootLoading: boolean) {
  const [paging, setPagingState] = useState<MultiSelectPagingState | null>(null);
  const handler = useRef<(() => void) | undefined>(undefined);
  // The page last asked for. It lives with the root, so reopening the list does not ask again.
  const requested = useRef<string | null>(null);
  const busy = rootLoading || Boolean(paging?.loading);
  // A search in flight replaces the options: its first page may look like the one before, so each
  // search counts as a new epoch of requests.
  const [search, setSearch] = useState({ epoch: 0, loading: rootLoading });
  if (search.loading !== rootLoading)
    setSearch({ epoch: search.epoch + (rootLoading ? 1 : 0), loading: rootLoading });
  const epoch = search.epoch;
  const claimRequest = useCallback(
    (key: string) => {
      const next = `${epoch}|${key}`;
      if (requested.current === next) return false;
      requested.current = next;
      return true;
    },
    [epoch]
  );
  const setPaging = useCallback((next: MultiSelectPagingState | null) => {
    setPagingState((current) =>
      current !== null &&
      next !== null &&
      current.hasMore === next.hasMore &&
      current.loading === next.loading &&
      current.error === next.error &&
      current.total === next.total
        ? current
        : next
    );
  }, []);
  const setLoadMoreHandler = useCallback((next: (() => void) | undefined) => {
    handler.current = next;
  }, []);
  // Never while a page or a search is loading: that includes a Retry for an older failure.
  const loadMore = useCallback(() => {
    if (!busy) handler.current?.();
  }, [busy]);
  return useMemo(
    () => ({ paging, setPaging, setLoadMoreHandler, loadMore, claimRequest, searchEpoch: epoch }),
    [paging, setPaging, setLoadMoreHandler, loadMore, claimRequest, epoch]
  );
}

/**
 * Asks for the next page from a list. `key` identifies the loaded page (count, first value and
 * search text), so a request is made once per page: never again for the same page, never while a
 * page loads or after a failure, and a new search starts over. `retry` always asks.
 */
export function useLoadMoreRequest(key: string) {
  const { paging, loadMore, loading, claimRequest } = useMultiSelect();
  const canLoad = paging !== null && paging.hasMore && !paging.loading && !paging.error && !loading;
  const request = () => {
    if (!canLoad || !claimRequest(key)) return;
    loadMore();
  };
  // `ready` changes when a new request becomes possible: a sentinel that is still in view must ask.
  return { request, retry: loadMore, hasMore: paging?.hasMore ?? false, ready: canLoad };
}

// True once `flag` stayed true for `delay` ms: a short load needs no announcement.
function useDelayedFlag(flag: boolean, delay: number) {
  const [delayed, setDelayed] = useState(false);
  useEffect(() => {
    if (!flag) {
      const reset = setTimeout(() => setDelayed(false), 0);
      return () => clearTimeout(reset);
    }
    const timer = setTimeout(() => setDelayed(true), delay);
    return () => clearTimeout(timer);
  }, [flag, delay]);
  return flag && delayed;
}

interface PageTracking {
  count: number;
  loading: boolean;
  /** The page was abandoned: ignore its loading flag until it clears. */
  skip: boolean;
  epoch: number;
  message: string;
}

// The next tracking state for a render, or null when nothing changes. A page that was abandoned
// because a search took over the options announces nothing, a new attempt clears the last outcome
// (so the next one is announced again), and every page ends here: an empty one announces nothing.
function trackPage(
  tracked: PageTracking,
  now: { count: number; loading: boolean; error: boolean; epoch: number },
  labels: MultiSelectLabels
): PageTracking | null {
  const { count, loading, error, epoch } = now;
  if (tracked.loading && tracked.epoch !== epoch)
    return { count, loading: false, skip: loading, epoch, message: '' };
  if (tracked.skip && !loading) return { ...tracked, skip: false, count };
  if (loading && !error && !tracked.loading && !tracked.skip)
    return { ...tracked, count, loading: true, epoch, message: '' };
  if (error && tracked.message !== labels.loadMoreFailed)
    return { ...tracked, count, loading: false, message: labels.loadMoreFailed };
  if (tracked.loading && !loading && !error)
    return {
      ...tracked,
      count,
      loading: false,
      message: count > tracked.count ? labels.loadedMore(count) : '',
    };
  if (!tracked.loading && count !== tracked.count) return { ...tracked, count };
  return null;
}

// The polite message of the page: "Loading more…" when it is slow, "N options loaded", or the failure.
function usePageMessage(now: { count: number; loading: boolean; error: boolean; epoch: number }) {
  const { labels } = useMultiSelect();
  const slow = useDelayedFlag(now.loading, 1000);
  const [tracked, setTracked] = useState<PageTracking>({
    count: now.count,
    loading: false,
    skip: false,
    epoch: now.epoch,
    message: '',
  });
  const next = trackPage(tracked, now, labels);
  if (next) setTracked(next);
  return slow && !tracked.skip ? labels.loadingMore : tracked.message;
}

/**
 * Infinite loading for `MultiSelectList` and `MultiSelectVirtualList`: put it in the content next to
 * the list. It tells the list whether more pages exist, shows the loading row or the error, and
 * announces the page politely: "Loading more…" when it takes a while, then "N options loaded", or
 * the failure. A failed page adds a Retry row to the list, reachable with the arrow keys.
 */
export function MultiSelectLoadMore({
  hasMore,
  loading = false,
  error = false,
  total,
  onLoadMore,
}: Omit<MultiSelectPagingState, 'loading' | 'error'> & {
  /** A page is loading. */
  loading?: BooleanProp;
  /** The last page failed. A Retry row appears in the list. */
  error?: BooleanProp;
  /** Called once per loaded page when the end of the list is near, and by Retry. */
  onLoadMore: () => void;
}) {
  const { labels, options, setPaging, setLoadMoreHandler, searchEpoch } = useMultiSelect();
  useEffect(() => {
    setLoadMoreHandler(onLoadMore);
  });
  useEffect(() => {
    setPaging({ hasMore, loading, error, total });
  }, [setPaging, hasMore, loading, error, total]);
  useEffect(() => () => setPaging(null), [setPaging]);
  const message = usePageMessage({ count: options.length, loading, error, epoch: searchEpoch });
  return (
    <>
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-live-announcer="true"
        data-slot="multi-select-load-status"
      >
        {message}
      </span>
      {error ? (
        <div
          aria-hidden="true"
          data-slot="multi-select-load-error"
          className="px-2 py-1.5 text-sm text-destructive"
        >
          {labels.loadMoreFailed}
        </div>
      ) : loading ? (
        <div
          aria-hidden="true"
          data-slot="multi-select-loading-more"
          className="flex w-full items-center justify-center gap-2 py-1.5 text-center text-sm text-muted-foreground"
        >
          <IconPlaceholder
            lucide="LoaderCircleIcon"
            tabler="IconLoader2"
            hugeicons="Loading03Icon"
            phosphor="SpinnerIcon"
            remixicon="RiLoader4Line"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          {labels.loadingMore}
        </div>
      ) : null}
    </>
  );
}
