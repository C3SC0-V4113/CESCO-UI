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
};
const emptyValues: readonly MultiSelectValue[] = [];
const hasSameSelection = (
  current: readonly MultiSelectValue[],
  next: readonly MultiSelectValue[]
) => current.length === next.length && current.every((item, index) => item === next[index]);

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
  loading: boolean;
  formResetting: React.RefObject<boolean>;
  setValue: (value: MultiSelectValue[]) => void;
  removeValue: (value: MultiSelectValue) => void;
}

const MultiSelectContext = React.createContext<MultiSelectContextValue | null>(null);

export function useMultiSelect() {
  const context = React.useContext(MultiSelectContext);
  if (!context) throw new Error('Multi-select parts must be inside MultiSelectRoot');
  return context;
}

// A native reset restores each option to its defaultSelected state. React only sets
// option.selected, so mirror the reset baseline and the current selection by option role.
// While a native reset waits for its state restore, the root carries data-reset-pending. Slots
// then keep the reset DOM state and only refresh defaults, so an unrelated commit (or a slot that
// mounts later) cannot re-select the stale selection.
const rootSelector = '[data-slot="multi-select-root"]';
const syncFormSlot = (control: HTMLSelectElement | null, atBaseline: boolean) => {
  if (!control) return;
  const root = control.closest<HTMLElement>(rootSelector);
  if (atBaseline && root) delete root.dataset.resetPending;
  const resetPending = root?.dataset.resetPending === 'true';
  for (const option of control.options) {
    option.defaultSelected = option.dataset.baseline === 'true';
    // A pending reset means the form data should show the baseline, also for slots that mounted
    // after the native reset.
    option.selected = (resetPending ? option.dataset.baseline : option.dataset.current) === 'true';
  }
};

const setResetPending = (root: HTMLElement | null, pending: boolean) => {
  if (!root) return;
  if (pending) root.dataset.resetPending = 'true';
  else delete root.dataset.resetPending;
};

const resyncFormSlots = (root: HTMLElement | null) => {
  for (const control of root?.querySelectorAll<HTMLSelectElement>(
    '[data-slot="multi-select-form-control"]'
  ) ?? []) {
    syncFormSlot(control, false);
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
  loading = false,
  children,
}: MultiSelectRootProps<T>) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const formResetting = React.useRef(false);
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
  const atBaseline = hasSameSelection(selected, baselineValues);
  const formSlots = Array.from(
    { length: Math.max(selected.length, baselineValues.length) },
    (_, index) => ({ current: selected[index], baseline: baselineValues[index] })
  );
  const handleReset = React.useEffectEvent(() => {
    const resetValue = [...defaultValue];
    if (hasSameSelection(selected, resetValue)) {
      setResetPending(rootRef.current, false);
      return;
    }
    if (value === undefined) setUncontrolled(resetValue);
    else onValueChange?.(resetValue);
  });
  const markResetPending = React.useEffectEvent(() => {
    if (value === undefined) setResetPending(rootRef.current, true);
  });
  const resetTimers = React.useRef(new Set<ReturnType<typeof setTimeout>>());
  const scheduleResetDecision = React.useEffectEvent((event: Event) => {
    // Decide in a task: for user-initiated resets, browsers run microtask checkpoints between
    // listeners, so later listeners may still call preventDefault after a microtask.
    const timer = setTimeout(() => {
      resetTimers.current.delete(timer);
      if (event.defaultPrevented) {
        setResetPending(rootRef.current, false);
        resyncFormSlots(rootRef.current);
        return;
      }
      handleReset();
    }, 0);
    resetTimers.current.add(timer);
  });
  React.useEffect(() => {
    const form = rootRef.current?.closest('form');
    if (!form) return;
    const disposed = { current: false };
    const timers = resetTimers.current;

    const captureListener = (event: Event) => {
      formResetting.current = true;
      markResetPending();
      queueMicrotask(() => {
        if (disposed.current) return;
        formResetting.current = false;
      });
      scheduleResetDecision(event);
    };
    form.addEventListener('reset', captureListener, true);
    return () => {
      disposed.current = true;
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      form.removeEventListener('reset', captureListener, true);
    };
  }, []);
  const setValue = React.useCallback(
    (next: MultiSelectValue[]) => {
      if (disabled) return;
      const unique = [...new Set(next)] as T[];
      const uniqueValues = new Set(unique);
      const selectedValues = new Set(selected);
      const typed = [
        ...selected.filter((item) => uniqueValues.has(item as T)),
        ...unique.filter((item) => !selectedValues.has(item)),
      ];
      if (maxSelected != null && typed.length > maxSelected && typed.length > selected.length)
        return;
      if (hasSameSelection(selected, typed)) return;
      if (value === undefined) setUncontrolled(typed);
      onValueChange?.(typed);
    },
    [disabled, maxSelected, onValueChange, selected, value]
  );
  const removeValue = React.useCallback(
    (removedValue: MultiSelectValue) => {
      const index = selected.findIndex((item) => item === removedValue);
      if (index < 0) return;
      const next = selected.filter((item) => item !== removedValue);
      setValue([...next]);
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
    [selected, setValue]
  );
  const context = React.useMemo(
    () => ({
      options,
      value: selected,
      selectedOptions,
      labels: { ...defaultMultiSelectLabels, ...labels },
      disabled,
      invalid,
      maxSelected,
      inputValue,
      onInputValueChange: handleInputValueChange,
      loading,
      formResetting,
      setValue,
      removeValue,
    }),
    [
      options,
      selected,
      selectedOptions,
      labels,
      disabled,
      invalid,
      maxSelected,
      inputValue,
      handleInputValueChange,
      loading,
      formResetting,
      setValue,
      removeValue,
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
                ref={(control) => syncFormSlot(control, atBaseline)}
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
      </div>
    </MultiSelectContext.Provider>
  );
}
