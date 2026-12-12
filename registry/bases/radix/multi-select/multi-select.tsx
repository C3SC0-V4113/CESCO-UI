'use client';

import { cn } from 'cn';
import { createContext, useContext, useEffect, useRef } from 'react';

import { Badge } from '@/registry/bases/radix/ui/badge';
import { Button } from '@/registry/bases/radix/ui/button';
import {
  Combobox,
  ComboboxChip,
  ComboboxCollection,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from '@/registry/bases/radix/ui/combobox';
import {
  MultiSelectRoot as SharedRoot,
  useMultiSelect,
  useMultiSelectSearchOwner,
  type MultiSelectOption,
  type MultiSelectRootProps,
  type MultiSelectValue as Value,
} from '@/registry/shared/components/multi-select';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import type * as React from 'react';

export type {
  MultiSelectOption,
  MultiSelectRootProps,
} from '@/registry/shared/components/multi-select';

type Option = MultiSelectOption<Value>;

const StaleHighlightContext = createContext<React.RefObject<boolean> | null>(null);

function Provider({
  children,
  presentation,
}: {
  children: React.ReactNode;
  presentation: 'chips' | 'trigger';
}) {
  const state = useMultiSelect();
  const { query, onSearchChange, selectFromList } = useMultiSelectSearchOwner();
  const reachedLimit = useRef(false);
  const staleHighlightRef = useRef(false);
  const selected = state.selectedOptions;
  const grouped = state.options.some((item) => item.group !== undefined);
  const groups = Array.from(new Set(state.options.map((item) => item.group ?? ''))).map(
    (group) => ({
      value: group,
      items: state.options.filter((item) => (item.group ?? '') === group),
    })
  );
  return (
    <StaleHighlightContext.Provider value={staleHighlightRef}>
      <Combobox
        multiple
        items={grouped ? groups : state.options}
        inputValue={query}
        // The list stays open after a selection, so Base UI's item-press close is cancelled.
        // The search text is cleared once: by Base UI in the trigger presentation (its input lives
        // in the popup, which also keeps the toggled option highlighted), and by selectFromList in
        // the chips presentation. keepSearchOnSelect cancels the clear in both.
        onOpenChange={(open, eventDetails) => {
          if (!open && eventDetails.reason === 'item-press' && !reachedLimit.current)
            eventDetails.cancel();
          else if (!open) staleHighlightRef.current = false;
        }}
        onInputValueChange={(next, eventDetails) => {
          if (
            eventDetails.isItemPress &&
            (presentation !== 'trigger' || state.keepSearchOnSelect)
          ) {
            eventDetails.cancel();
            return;
          }
          onSearchChange(next);
        }}
        value={selected}
        disabled={state.disabled}
        isItemEqualToValue={(a: Option, b: Option) => a.value === b.value}
        itemToStringLabel={(item: Option) => item.label}
        onValueChange={(items: Option[], eventDetails) => {
          if (eventDetails.reason === 'escape-key') return;
          const next = [
            ...items.map((item) => item.value),
            ...state.value.filter(
              (value) => !state.options.some((option) => option.value === value)
            ),
          ];
          reachedLimit.current =
            state.maxSelected !== undefined &&
            next.length >= state.maxSelected &&
            next.length > state.value.length;
          if (eventDetails.reason === 'item-press' && presentation !== 'trigger') {
            if (query && !state.keepSearchOnSelect) staleHighlightRef.current = true;
            selectFromList(next);
          } else if (eventDetails.reason === 'item-press') state.commitSelection(next);
          else state.setValue(next);
        }}
      >
        {children}
      </Combobox>
    </StaleHighlightContext.Provider>
  );
}

export function MultiSelectRoot<T extends Value = string>({
  children,
  presentation = 'chips',
  ...props
}: MultiSelectRootProps<T>) {
  return (
    <SharedRoot {...props}>
      <Provider presentation={presentation}>{children}</Provider>
    </SharedRoot>
  );
}

export function MultiSelectChips(props: React.ComponentProps<'div'>) {
  return <ComboboxChips {...props} data-slot="multi-select-chips" />;
}

function Remove({ option }: { option: Option }) {
  const { removeValue, labels, disabled } = useMultiSelect();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      disabled={disabled}
      aria-label={labels.remove(option.label)}
      data-slot="combobox-chip-remove"
      data-multi-select-value={`${typeof option.value}:${option.value}`}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={() => removeValue(option.value)}
    >
      <IconPlaceholder
        lucide="XIcon"
        tabler="IconX"
        hugeicons="Cancel01Icon"
        phosphor="XIcon"
        remixicon="RiCloseLine"
      />
    </Button>
  );
}

export function MultiSelectChipList({
  max,
  children,
}: {
  max?: number;
  children?: (option: Option) => React.ReactNode;
}) {
  const { selectedOptions: selected, labels } = useMultiSelect();
  const visible = max === undefined ? selected : selected.slice(0, Math.max(0, max));
  return (
    <div data-slot="multi-select-chip-list" className="contents">
      {visible.map((option) => (
        <ComboboxChip
          key={`${typeof option.value}:${option.value}`}
          className="max-w-full min-w-0"
          showRemove={false}
        >
          <span className="max-w-full min-w-0 truncate">
            {children ? children(option) : option.label}
          </span>
          <Remove option={option} />
        </ComboboxChip>
      ))}
      {selected.length > visible.length && (
        <Badge variant="secondary">{labels.overflow(selected.length - visible.length)}</Badge>
      )}
    </div>
  );
}

export function MultiSelectInput(props: React.ComponentProps<'input'>) {
  const { labels, invalid, value, removeValue } = useMultiSelect();
  const staleHighlightRef = useContext(StaleHighlightContext);
  return (
    <ComboboxChipsInput
      placeholder={labels.searchPlaceholder}
      aria-invalid={invalid || undefined}
      {...props}
      onInput={(event) => {
        if (staleHighlightRef) staleHighlightRef.current = false;
        props.onInput?.(event);
      }}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event);
        if (event.defaultPrevented) return;
        if (staleHighlightRef && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
          staleHighlightRef.current = false;
        if (staleHighlightRef?.current && event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (event.key === 'Backspace' && event.currentTarget.value === '' && value.length > 0) {
          props.onKeyDown?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          event.stopPropagation();
          removeValue(value[value.length - 1]!, false);
        }
      }}
      data-slot="multi-select-input"
    />
  );
}

export function MultiSelectTrigger(props: React.ComponentProps<'button'>) {
  const { invalid } = useMultiSelect();
  return (
    <ComboboxTrigger
      aria-invalid={invalid || undefined}
      render={<Button variant="outline" />}
      {...props}
      className={cn('max-w-full min-w-0', props.className)}
      data-slot="multi-select-trigger"
    />
  );
}
export function MultiSelectValue({ children }: { children?: (option: Option) => React.ReactNode }) {
  const { value, labels, selectedOptions } = useMultiSelect();
  return (
    <span data-slot="multi-select-value" className="min-w-0 overflow-hidden">
      {value.length ? (
        children ? (
          <>
            <span className="sr-only">
              {selectedOptions.map((option) => option.label).join(', ')}
            </span>
            <span aria-hidden="true" className="flex min-w-0 flex-nowrap overflow-hidden">
              {selectedOptions.map((option) => (
                <span key={`${typeof option.value}:${option.value}`} className="min-w-0 truncate">
                  {children(option)}
                </span>
              ))}
            </span>
          </>
        ) : (
          labels.selectedCount(value.length)
        )
      ) : (
        labels.placeholder
      )}
    </span>
  );
}
export function MultiSelectContent(props: React.ComponentProps<'div'>) {
  return <ComboboxContent {...props} data-slot="multi-select-content" />;
}
export function MultiSelectSearch(props: React.ComponentProps<'input'>) {
  const { labels } = useMultiSelect();
  return (
    <ComboboxInput
      showTrigger={false}
      placeholder={labels.searchPlaceholder}
      {...props}
      data-slot="multi-select-search"
    />
  );
}
export function MultiSelectList({ children }: { children: (option: Option) => React.ReactNode }) {
  const { options } = useMultiSelect();
  const grouped = options.some((item) => item.group !== undefined);
  return (
    <ComboboxList data-slot="multi-select-list">
      {grouped
        ? (group: { value: string; items: Option[] }) => (
            <ComboboxGroup key={group.value} items={group.items} data-slot="multi-select-group">
              {group.value && (
                <ComboboxLabel data-slot="multi-select-label">{group.value}</ComboboxLabel>
              )}
              <ComboboxCollection>{children}</ComboboxCollection>
            </ComboboxGroup>
          )
        : children}
    </ComboboxList>
  );
}
export function MultiSelectItem({
  option,
  children,
}: {
  option: Option;
  children?: React.ReactNode;
}) {
  const { value, maxSelected } = useMultiSelect();
  const touchClickRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (touchClickRef.current) clearTimeout(touchClickRef.current);
    },
    []
  );
  return (
    <ComboboxItem
      onPointerUp={(event) => {
        if (event.pointerType !== 'touch' || !event.isPrimary) return;
        const item = event.currentTarget;
        // WebKit can suppress the click after Base UI prevents pointerdown to preserve focus.
        // A native click cancels this fallback in browsers that deliver it normally.
        touchClickRef.current = setTimeout(() => item.click(), 0);
      }}
      onPointerCancel={() => {
        if (touchClickRef.current) clearTimeout(touchClickRef.current);
      }}
      onClickCapture={() => {
        if (touchClickRef.current) clearTimeout(touchClickRef.current);
      }}
      data-slot="multi-select-item"
      value={option}
      disabled={
        option.disabled ||
        (maxSelected !== undefined && value.length >= maxSelected && !value.includes(option.value))
      }
    >
      {children ?? option.label}
    </ComboboxItem>
  );
}
export function MultiSelectEmpty() {
  const { labels, loading } = useMultiSelect();
  return (
    <ComboboxEmpty data-slot="multi-select-empty">
      {loading ? labels.loading : labels.empty}
    </ComboboxEmpty>
  );
}
export function MultiSelectGroup(
  props: React.ComponentProps<'div'> & { items?: readonly Option[] }
) {
  return <ComboboxGroup {...props} data-slot="multi-select-group" />;
}
export function MultiSelectLabel(props: React.ComponentProps<'div'>) {
  return <ComboboxLabel {...props} data-slot="multi-select-label" />;
}
export function MultiSelectClear() {
  const { value, setValue, labels, disabled } = useMultiSelect();
  return (
    <Button
      data-slot="multi-select-clear"
      type="button"
      variant="ghost"
      disabled={disabled || !value.length}
      onClick={() => setValue([])}
    >
      {labels.clear}
    </Button>
  );
}
export function MultiSelectSelectedList({
  children,
}: {
  children?: (option: Option) => React.ReactNode;
}) {
  const { selectedOptions } = useMultiSelect();
  return (
    <div data-slot="multi-select-selected-list" className="flex flex-wrap gap-1">
      {selectedOptions.map((option) => (
        <Badge key={`${typeof option.value}:${option.value}`} variant="secondary">
          <span className="min-w-0 truncate">{children ? children(option) : option.label}</span>
          <Remove option={option} />
        </Badge>
      ))}
    </div>
  );
}

function MultiSelectPopup() {
  return (
    <MultiSelectContent>
      <MultiSelectEmpty />
      <MultiSelectList>
        {(option) => (
          <MultiSelectItem key={`${typeof option.value}:${option.value}`} option={option} />
        )}
      </MultiSelectList>
    </MultiSelectContent>
  );
}

function MultiSelectDefaultControl({ label }: { label: string }) {
  return (
    <MultiSelectChips>
      <MultiSelectChipList />
      <MultiSelectInput aria-label={label} />
    </MultiSelectChips>
  );
}

export function MultiSelect<T extends Value = string>(
  props: Omit<MultiSelectRootProps<T>, 'children' | 'presentation'> & { 'aria-label'?: string }
) {
  const { 'aria-label': ariaLabel, ...root } = props;
  return (
    <MultiSelectRoot {...root}>
      <MultiSelectDefaultControl
        label={ariaLabel ?? root.labels?.placeholder ?? 'Select options'}
      />
      <MultiSelectPopup />
    </MultiSelectRoot>
  );
}
