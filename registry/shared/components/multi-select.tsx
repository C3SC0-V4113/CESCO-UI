'use client';

import * as React from 'react';

import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import {
  escapeRegExp,
  hasEnabledActiveOption,
  sameText,
  useMultiSelectSearch,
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
  /** Accessible name of the group that holds the Create option when options are grouped. */
  actions: string;
  /** Announced when a typed tag matches a selected value. */
  tagDuplicate: (tag: string) => string;
  /** Announced when a typed tag was rejected by `validateTag` or the selection limit. */
  tagInvalid: (tag: string) => string;
  /** Announced after several tags were pasted at once. */
  tagsAdded: (added: number, skipped: number, count: number) => string;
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
  actions: 'Actions',
  tagDuplicate: (tag) => `${tag} is already selected`,
  tagInvalid: (tag) => `${tag} cannot be added`,
  tagsAdded: (added, skipped, count) =>
    `${added} added${skipped ? `, ${skipped} skipped` : ''}, ${count} selected`,
};

const emptyValues: readonly MultiSelectValue[] = [];
const emptyDelimiters: readonly string[] = [];
const hasSameSelection = (
  current: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[]
) => current.length === next.length && current.every((item, index) => Object.is(item, next[index]));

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

type BooleanProp = boolean;
type Announcer = (
  previous: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[]
) => string | null;

type Presentation = 'chips' | 'trigger';
type CreatedOption<T extends MultiSelectValue> = MultiSelectOption<T> | null | undefined | void;

export interface MultiSelectBaseProps<T extends MultiSelectValue = string> {
  options: readonly MultiSelectOption<T>[];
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
   * is selected and its label shown), or null/undefined to cancel. A rejection is treated as a failure:
   * the text is kept and `labels.createFailed` is announced.
   */
  onCreate?: (query: string) => CreatedOption<T> | Promise<CreatedOption<T>>;
  children: React.ReactNode;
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
  formResetting: React.RefObject<boolean>;
  /** Announces a message through the persistent live region. */
  announce: (message: string) => void;
  /** Runs `onCreate` for the query and selects the result once it is confirmed. */
  requestCreate: (query: string, onCommitted?: () => void) => void;
  /** Adds typed or pasted tags. Calls `onCommitted` once the selection was confirmed. */
  addTags: (tokens: readonly string[], onCommitted?: () => void) => void;
  setValue: (value: MultiSelectValue[]) => void;
  removeValue: (value: MultiSelectValue, restoreFocus?: boolean) => void;
  /** Applies a selection coming from the option list. Returns true when it changed. */
  commitSelection: (value: MultiSelectValue[], onCommitted?: () => void) => boolean;
}

const MultiSelectContext = React.createContext<MultiSelectContextValue | null>(null);

export function useMultiSelect() {
  const context = React.useContext(MultiSelectContext);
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
  const [search, setSearch] = React.useState('');
  const [doneQuery, setDoneQuery] = React.useState<string | null>(null);
  const query = inputValue ?? search;
  const queryRef = React.useRef(query);
  React.useEffect(() => {
    queryRef.current = query;
  });
  const onSearchChange = React.useCallback(
    (next: string) => {
      if (inputValue === undefined) setSearch(next);
      setDoneQuery((done) => (done !== null && next.trim() !== done ? null : done));
      onInputValueChange?.(next);
    },
    [inputValue, onInputValueChange]
  );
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
  return { query, onSearchChange, selectFromList, createQuery, createLabel, createFromList };
}

/** Keyboard and paste handlers for free tags, or null when free tags are off. */
export function useMultiSelectTagInput() {
  const { freeTags, tagDelimiters, addTags, keepSearchOnSelect } = useMultiSelect();
  const { onSearchChange } = useMultiSelectSearch();
  if (!freeTags) return null;
  const commit = (tokens: readonly string[]) =>
    addTags(tokens, () => {
      if (!keepSearchOnSelect) onSearchChange('');
    });
  return {
    /** Returns true when the key was consumed. */
    onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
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
      commit([input.value]);
      return true;
    },
    onPaste(event: React.ClipboardEvent<HTMLInputElement>) {
      const text = event.clipboardData.getData('text');
      const separators = [...tagDelimiters, '\n', '\r'];
      if (!separators.some((separator) => text.includes(separator))) return;
      event.preventDefault();
      const pattern = new RegExp(separators.map(escapeRegExp).join('|'));
      commit(text.split(pattern));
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
  rootRef: React.RefObject<HTMLDivElement | null>,
  formResetting: React.RefObject<boolean>,
  onReset: () => void
) {
  const handleReset = React.useEffectEvent(onReset);
  React.useEffect(() => {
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
  setExtraLabels: React.Dispatch<React.SetStateAction<ReadonlyMap<MultiSelectValue, string>>>;
}

// Creating an option and adding free tags. Both resolve against the state at the time they finish
// (a latest-props ref), so a reset, an unmount or a removed chip during an async onCreate is respected.
function useCreateAndTags<T extends MultiSelectValue>(args: CreateAndTagsArgs<T>) {
  const { announce, labelLookup, validateTag, setExtraLabels } = args;
  const operation = React.useRef(0);
  const creatingRef = React.useRef(false);
  const [creating, setCreating] = React.useState(false);
  const latest = React.useRef(args);
  React.useEffect(() => {
    latest.current = args;
  });
  React.useEffect(
    () => () => {
      // Invalidate a create that is still pending when the root unmounts.
      operation.current += 1;
    },
    []
  );
  const cancelCreate = React.useCallback(() => {
    operation.current += 1;
    creatingRef.current = false;
    setCreating(false);
  }, []);
  const requestCreate = React.useCallback(
    (query: string, onCommitted?: () => void) => {
      const start = latest.current;
      if (!start.onCreate || start.disabled || creatingRef.current) return;
      const id = ++operation.current;
      creatingRef.current = true;
      setCreating(true);
      const finish = (created: CreatedOption<T>) => {
        // Resolve against the state of now: the root may have reset, unmounted or changed meanwhile.
        if (id !== operation.current) return;
        creatingRef.current = false;
        setCreating(false);
        const now = latest.current;
        const fail = () => announce(now.labels.createFailed(query));
        if (!created || now.disabled) return fail();
        const option = created as MultiSelectOption<T>;
        setExtraLabels((map) => new Map(map).set(option.value, option.label));
        if (now.selected.some((item) => Object.is(item, option.value))) return onCommitted?.();
        const next = [...now.selected, option.value];
        const committed = now.applyValue(
          next,
          (_previous, after) => now.labels.created(option.label, after.length),
          onCommitted
        );
        if (committed === null) fail();
      };
      Promise.resolve()
        .then(() => start.onCreate?.(query))
        .then(finish, () => finish(null));
    },
    [announce, setExtraLabels]
  );
  const addTags = React.useCallback(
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
        const label = labelLookup.get(item) ?? byValue.get(item);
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
        else if (full || match?.disabled || (!match && validateTag && !validateTag(tag)))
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
    [announce, labelLookup, validateTag]
  );
  return { creating, requestCreate, addTags, cancelCreate };
}

// Remembers the labels of selected values while they are missing from `options` (a server search
// that moved on, a value restored by a form), then maps the selection to option objects.
function useSelectedOptions<T extends MultiSelectValue>(
  options: readonly MultiSelectOption<T>[],
  defaultValue: readonly T[],
  selected: readonly T[],
  extraLabels: ReadonlyMap<MultiSelectValue, string>
) {
  const [selectedOptionCache, setSelectedOptionCache] = React.useState<ReadonlyMap<T, string>>(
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
  const selectedOptions: MultiSelectOption<MultiSelectValue>[] = selected.map(
    (item) =>
      optionByValue.get(item) ?? {
        value: item,
        label: nextSelectedOptionCache.get(item) ?? extraLabels.get(item) ?? String(item),
      }
  );
  return { selectedOptionCache, selectedOptions };
}

export function MultiSelectRoot<T extends MultiSelectValue = string>({
  presentation = 'chips',
  freeTags: freeTagsProp = false,
  tagDelimiters = emptyDelimiters,
  validateTag,
  filter = true,
  onCreate,
  options,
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
  const rootRef = React.useRef<HTMLDivElement>(null);
  const formResetting = React.useRef(false);
  const pendingAnnouncement = React.useRef<{
    previous: readonly MultiSelectValue[];
    expected: readonly MultiSelectValue[];
    onCommitted?: () => void;
    announcer?: Announcer;
  } | null>(null);
  const [extraLabels, setExtraLabels] = React.useState<ReadonlyMap<MultiSelectValue, string>>(
    () => new Map()
  );
  const [uncontrolled, setUncontrolled] = React.useState<readonly T[]>(defaultValue);
  const selected = value ?? uncontrolled;
  const { selectedOptionCache, selectedOptions } = useSelectedOptions(
    options,
    defaultValue,
    selected,
    extraLabels
  );
  const handleInputValueChange = React.useCallback(
    (next: string) => {
      onInputValueChange?.(next);
    },
    [onInputValueChange]
  );
  const freeTags = freeTagsProp && presentation !== 'trigger';
  const baselineValues: readonly T[] = value ?? defaultValue;
  const formSlots = Array.from(
    { length: Math.max(selected.length, baselineValues.length) },
    (_, index) => ({ current: selected[index], baseline: baselineValues[index] })
  );
  const [announcement, setAnnouncement] = React.useState<{ id: number; message: string } | null>(
    null
  );
  React.useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(null), 5000);
    return () => clearTimeout(timer);
  }, [announcement]);
  const mergedLabels = React.useMemo(() => ({ ...defaultMultiSelectLabels, ...labels }), [labels]);
  const announce = React.useCallback((message: string) => {
    setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
  }, []);
  // Announce when loading starts, not on every keystroke and not when it ends.
  const [wasLoading, setWasLoading] = React.useState(loading);
  if (wasLoading !== loading) {
    setWasLoading(loading);
    if (loading) announce(mergedLabels.loading);
  }
  const labelLookup = React.useMemo(
    () => new Map<MultiSelectValue, string>([...extraLabels, ...selectedOptionCache]),
    [extraLabels, selectedOptionCache]
  );
  const announceChange = React.useCallback(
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
  const announceCommitted = React.useEffectEvent(announceChange);
  React.useEffect(() => {
    const pending = pendingAnnouncement.current;
    if (!pending || hasSameSelection(selected, pending.previous)) return;
    pendingAnnouncement.current = null;
    if (!hasSameSelection(selected, pending.expected)) return;
    queueMicrotask(() => {
      announceCommitted(pending.previous, selected, pending.announcer);
      pending.onCommitted?.();
    });
  }, [selected]);
  const applyValue = React.useCallback(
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
  const setValue = React.useCallback(
    (next: MultiSelectValue[]) => {
      pendingAnnouncement.current = null;
      applyValue(next);
    },
    [applyValue]
  );
  const commitSelection = React.useCallback(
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
  const removeValue = React.useCallback(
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
  const context = React.useMemo(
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
      creatable: onCreate !== undefined,
      creating,
      freeTags,
      tagDelimiters,
      formResetting,
      announce,
      requestCreate,
      addTags,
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
      onCreate,
      creating,
      freeTags,
      tagDelimiters,
      formResetting,
      announce,
      requestCreate,
      addTags,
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
