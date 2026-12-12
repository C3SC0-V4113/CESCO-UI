'use client';

import * as React from 'react';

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
};
const emptyValues: readonly MultiSelectValue[] = [];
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

export interface MultiSelectRootProps<T extends MultiSelectValue = string> {
  options: readonly MultiSelectOption<T>[];
  presentation?: 'chips' | 'trigger';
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
  loading?: BooleanProp;
  children: React.ReactNode;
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
  formResetting: React.RefObject<boolean>;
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
  const { inputValue, onInputValueChange, keepSearchOnSelect, commitSelection } = useMultiSelect();
  const [search, setSearch] = React.useState('');
  const query = inputValue ?? search;
  const onSearchChange = React.useCallback(
    (next: string) => {
      if (inputValue === undefined) setSearch(next);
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
  return { query, onSearchChange, selectFromList };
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

export function MultiSelectRoot<T extends MultiSelectValue = string>({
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
}: MultiSelectRootProps<T>) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const formResetting = React.useRef(false);
  const pendingAnnouncement = React.useRef<{
    previous: readonly MultiSelectValue[];
    expected: readonly MultiSelectValue[];
    onCommitted?: () => void;
  } | null>(null);
  const [uncontrolled, setUncontrolled] = React.useState<readonly T[]>(defaultValue);
  const selected = value ?? uncontrolled;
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
  const handleInputValueChange = React.useCallback(
    (next: string) => {
      onInputValueChange?.(next);
    },
    [onInputValueChange]
  );
  const selectedOptions = selected.map((item) => {
    const option = options.find((candidate) => candidate.value === item);
    if (option) return option;
    return { value: item, label: nextSelectedOptionCache.get(item) ?? String(item) };
  });
  const baselineValues: readonly T[] = value ?? defaultValue;
  const formSlots = Array.from(
    { length: Math.max(selected.length, baselineValues.length) },
    (_, index) => ({ current: selected[index], baseline: baselineValues[index] })
  );
  const handleReset = React.useEffectEvent(() => {
    pendingAnnouncement.current = null;
    const resetValue = [...defaultValue];
    if (hasSameSelection(selected, resetValue)) return;
    if (value === undefined) setUncontrolled(resetValue);
    else onValueChange?.(resetValue);
  });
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
  }, []);
  const [announcement, setAnnouncement] = React.useState<{ id: number; message: string } | null>(
    null
  );
  React.useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(null), 5000);
    return () => clearTimeout(timer);
  }, [announcement]);
  const mergedLabels = React.useMemo(() => ({ ...defaultMultiSelectLabels, ...labels }), [labels]);
  const announceChange = React.useCallback(
    (previous: readonly MultiSelectValue[], next: readonly MultiSelectValue[]) => {
      const message = selectionMessage(previous, next, options, selectedOptionCache, mergedLabels);
      if (message === null) return;
      setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
    },
    [mergedLabels, options, selectedOptionCache]
  );
  const announceCommitted = React.useEffectEvent(announceChange);
  React.useEffect(() => {
    const pending = pendingAnnouncement.current;
    if (!pending || hasSameSelection(selected, pending.previous)) return;
    pendingAnnouncement.current = null;
    if (!hasSameSelection(selected, pending.expected)) return;
    queueMicrotask(() => {
      announceCommitted(pending.previous, selected);
      pending.onCommitted?.();
    });
  }, [selected]);
  const applyValue = React.useCallback(
    (
      next: MultiSelectValue[],
      announce = false,
      onCommitted?: () => void
    ): MultiSelectValue[] | null => {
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
      else if (announce)
        pendingAnnouncement.current = { previous: selected, expected: typed, onCommitted };
      onValueChange?.(typed);
      if (value === undefined && announce) {
        announceChange(selected, typed);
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
      formResetting,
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
      formResetting,
      setValue,
      removeValue,
      commitSelection,
    ]
  );
  return (
    <MultiSelectContext.Provider value={context}>
      <div ref={rootRef} data-slot="multi-select-root">
        {name &&
          formSlots.map(({ current, baseline }, index) => {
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
                disabled={disabled}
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
