'use client';

import * as React from 'react';

export type MultiSelectValue = string | number;

export interface MultiSelectOption<T extends MultiSelectValue = string> {
  value: T;
  label: string;
  disabled?: boolean;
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

export interface MultiSelectRootProps<T extends MultiSelectValue = string> {
  options: readonly MultiSelectOption<T>[];
  presentation?: 'chips' | 'trigger';
  value?: readonly T[];
  defaultValue?: readonly T[];
  onValueChange?: (value: T[]) => void;
  labels?: Partial<MultiSelectLabels>;
  name?: string;
  disabled?: React.InputHTMLAttributes<HTMLInputElement>['disabled'];
  invalid?: React.InputHTMLAttributes<HTMLInputElement>['disabled'];
  maxSelected?: number;
  inputValue?: string;
  onInputValueChange?: (value: string) => void;
  loading?: React.InputHTMLAttributes<HTMLInputElement>['disabled'];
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
    () => {
      const initialSelection = new Set(value ?? defaultValue);
      return new Map(
        options
          .filter((option) => initialSelection.has(option.value))
          .map((option) => [option.value, option.label])
      );
    }
  );
  const rememberSelectedOptions = React.useCallback(
    (values: readonly MultiSelectValue[]) => {
      const rememberedValues = new Set<T>([...defaultValue, ...(values as readonly T[])]);
      setSelectedOptionCache((previous) => {
        const next = new Map(previous);
        for (const key of next.keys()) {
          if (!rememberedValues.has(key)) next.delete(key);
        }
        for (const option of options) {
          if (rememberedValues.has(option.value)) next.set(option.value, option.label);
        }
        if (
          next.size === previous.size &&
          [...next].every(([key, label]) => previous.get(key) === label)
        ) {
          return previous;
        }
        return next;
      });
    },
    [defaultValue, options]
  );
  const seedSelectedOptionCache = React.useEffectEvent(() => {
    rememberSelectedOptions(selected);
  });
  React.useEffect(() => {
    queueMicrotask(seedSelectedOptionCache);
  }, [options, selected]);
  const handleInputValueChange = React.useCallback(
    (next: string) => {
      rememberSelectedOptions(selected);
      onInputValueChange?.(next);
    },
    [onInputValueChange, rememberSelectedOptions, selected]
  );
  const selectedOptions = selected.map((item) => {
    const option = options.find((candidate) => candidate.value === item);
    if (option) return option;
    return { value: item, label: selectedOptionCache.get(item) ?? String(item) };
  });
  const handleReset = React.useEffectEvent(() => {
    const resetValue = [...defaultValue];
    if (hasSameSelection(selected, resetValue)) return;
    rememberSelectedOptions(resetValue);
    if (value === undefined) setUncontrolled(resetValue);
    else onValueChange?.(resetValue);
  });
  React.useEffect(() => {
    const form = rootRef.current?.closest('form');
    if (!form) return;

    const captureListener = () => {
      formResetting.current = true;
      queueMicrotask(() => {
        formResetting.current = false;
      });
    };
    const listener = (event: Event) => {
      queueMicrotask(() => {
        if (!event.defaultPrevented) handleReset();
      });
    };
    form.addEventListener('reset', captureListener, true);
    form.addEventListener('reset', listener);
    return () => {
      form.removeEventListener('reset', captureListener, true);
      form.removeEventListener('reset', listener);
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
      rememberSelectedOptions(typed);
      if (value === undefined) setUncontrolled(typed);
      onValueChange?.(typed);
    },
    [disabled, maxSelected, onValueChange, rememberSelectedOptions, selected, value]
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
          selected.map((item) => (
            <input
              key={`${typeof item}:${item}`}
              type="hidden"
              name={name}
              value={String(item)}
              disabled={disabled}
              data-slot="multi-select-hidden-input"
            />
          ))}
        {children}
      </div>
    </MultiSelectContext.Provider>
  );
}
