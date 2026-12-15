'use client';

import { cn } from 'cn';
import { createContext, useContext, useEffect, useMemo, useRef, useId } from 'react';
import {
  Autocomplete,
  ButtonContext,
  Collection,
  ComboBoxStateContext,
  Header,
  ListBoxSection,
  ListStateContext,
  SearchField,
  TagGroup,
  TagList,
  useFilter,
} from 'react-aria-components';

import { Badge } from '@/registry/bases/aria/ui/badge';
import { Button } from '@/registry/bases/aria/ui/button';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
} from '@/registry/bases/aria/ui/combobox';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/registry/bases/aria/ui/input-group';
import {
  Select,
  SelectEmpty,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectList,
  SelectPopover,
  SelectTrigger,
  SelectValue,
} from '@/registry/bases/aria/ui/select';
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
type ComboBoxStateValue = NonNullable<React.ContextType<typeof ComboBoxStateContext>>;
type ListStateValue = NonNullable<React.ContextType<typeof ListStateContext>>;
type Presentation = 'chips' | 'trigger';
const PresentationContext = createContext<Presentation>('chips');
const optionKey = (value: Value) =>
  `multi-select-option:${typeof value}:${encodeURIComponent(String(value))}`;
const groupKey = (value: string) => `multi-select-group:${encodeURIComponent(value)}`;
const SearchContext = createContext<{ value: string; onChange: (value: string) => void } | null>(
  null
);
function useSearch() {
  const context = useContext(SearchContext);
  if (!context) throw new Error('Multi-select search requires MultiSelectRoot');
  return context;
}
const ListStateRefContext = createContext<{ current: ListStateValue | null } | null>(null);
function usePresentation() {
  return useContext(PresentationContext);
}

// The trigger's list state is only visible inside an item, so each item captures it. jsdom passes
// without this sync, but real browsers fall back to the first option after the filter clears, so
// the next Enter would toggle a different option than the one announced as active.
function CaptureListState() {
  const state = useContext(ListStateContext);
  const stateRef = useContext(ListStateRefContext);
  useEffect(() => {
    if (!stateRef || !state) return;
    stateRef.current = state;
    return () => {
      if (stateRef.current === state) stateRef.current = null;
    };
  }, [state, stateRef]);
  return null;
}
function CaptureComboBoxState({ stateRef }: { stateRef: { current: ComboBoxStateValue | null } }) {
  const state = useContext(ComboBoxStateContext);
  useEffect(() => {
    stateRef.current = state;
  });
  return null;
}

function Provider({
  children,
  presentation,
}: {
  children: React.ReactNode;
  presentation: Presentation;
}) {
  const state = useMultiSelect();
  const { query, onSearchChange, selectFromList } = useMultiSelectSearchOwner();
  const searchContext = useMemo(
    () => ({ value: query, onChange: onSearchChange }),
    [query, onSearchChange]
  );
  const optionValuesByKey = new Map(
    [...state.options, ...state.selectedOptions].map((option) => [
      optionKey(option.value),
      option.value,
    ])
  );
  const comboBoxStateRef = useRef<ComboBoxStateValue | null>(null);
  const listStateRef = useRef<ListStateValue | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    },
    []
  );
  const setValue = (next: readonly (string | number)[]) => {
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    if (state.formResetting.current) return;
    const currentKeys = new Set(state.value.map(optionKey));
    const nextKeys = new Set(next.map(String));
    const toggledKey =
      [...nextKeys].find((key) => !currentKeys.has(key)) ??
      [...currentKeys].find((key) => !nextKeys.has(key));
    const changed = selectFromList([
      ...next.flatMap((key) => {
        const value = optionValuesByKey.get(String(key));
        return value === undefined ? [] : [value];
      }),
      ...state.value.filter((value) => !state.options.some((option) => option.value === value)),
    ]);
    if (!changed || state.keepSearchOnSelect || toggledKey === undefined) return;
    // React Aria drops the active option when the filter text changes. Make the toggled option
    // active again once the cleared list has rendered and React Aria has reset its own state.
    highlightTimer.current = setTimeout(() => {
      if (presentation === 'trigger') {
        const listState = listStateRef.current;
        if (!listState?.collection.getItem(toggledKey)) return;
        if (!listState.selectionManager.canSelectItem(toggledKey)) return;
        listState.selectionManager.setFocusedKey(toggledKey);
        return;
      }
      const comboBoxState = comboBoxStateRef.current;
      if (!comboBoxState?.isOpen || comboBoxState.inputValue !== '') return;
      if (!comboBoxState.collection.getItem(toggledKey)) return;
      if (!comboBoxState.selectionManager.canSelectItem(toggledKey)) return;
      comboBoxState.selectionManager.setFocusedKey(toggledKey);
    }, 0);
  };
  const selectedKeys = state.value.map(optionKey);
  const disabledKeys = state.options
    .filter(
      (item) =>
        item.disabled ||
        (state.maxSelected !== undefined &&
          state.value.length >= state.maxSelected &&
          !state.value.includes(item.value))
    )
    .map((item) => optionKey(item.value));
  const control =
    presentation === 'trigger' ? (
      <Select
        className="max-w-full min-w-0"
        selectionMode="multiple"
        aria-label={state.value.length ? ' ' : state.labels.placeholder}
        value={selectedKeys}
        onChange={setValue}
        disabledKeys={disabledKeys}
        isDisabled={state.disabled}
        isInvalid={state.invalid}
      >
        {children}
      </Select>
    ) : (
      <Combobox
        selectionMode="multiple"
        aria-label={state.labels.placeholder}
        value={selectedKeys}
        onChange={setValue}
        disabledKeys={disabledKeys}
        isDisabled={state.disabled}
        isInvalid={state.invalid}
        inputValue={query}
        onInputChange={onSearchChange}
        allowsEmptyCollection
      >
        <CaptureComboBoxState stateRef={comboBoxStateRef} />
        {children}
      </Combobox>
    );
  return (
    <SearchContext.Provider value={searchContext}>
      <ListStateRefContext.Provider value={listStateRef}>{control}</ListStateRefContext.Provider>
    </SearchContext.Provider>
  );
}

export function MultiSelectRoot<T extends Value = string>({
  children,
  presentation = 'chips',
  ...props
}: MultiSelectRootProps<T>) {
  return (
    <SharedRoot {...props}>
      <PresentationContext.Provider value={presentation}>
        <Provider presentation={presentation}>{children}</Provider>
      </PresentationContext.Provider>
    </SharedRoot>
  );
}

export function MultiSelectChips(props: React.ComponentProps<'div'>) {
  const state = useContext(ComboBoxStateContext);
  const { disabled } = useMultiSelect();
  const getInput = (group: HTMLElement, target: EventTarget | null) => {
    const input = group.querySelector<HTMLInputElement>(
      '[data-slot="multi-select-input"], input[role="combobox"]'
    );
    if (disabled || !input || input.matches(':disabled') || !(target instanceof Element))
      return null;
    const interactive = target.closest(
      '[data-slot="combobox-chip"], button, a[href], input, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex], [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="slider"], [role="combobox"], [role="textbox"]'
    );
    if (
      interactive &&
      interactive !== input &&
      interactive !== group &&
      group.contains(interactive)
    )
      return null;
    return input;
  };
  return (
    <ComboboxChips
      {...(props as React.ComponentProps<typeof ComboboxChips>)}
      data-slot="multi-select-chips"
      onPointerDown={(event) => {
        props.onPointerDown?.(event as React.PointerEvent<HTMLDivElement>);
        if (event.defaultPrevented || event.pointerType === 'touch' || event.button !== 0) return;
        const input = getInput(event.currentTarget, event.target);
        if (input && event.target !== input) event.preventDefault();
      }}
      onClick={(event) => {
        props.onClick?.(event as React.MouseEvent<HTMLDivElement>);
        if (event.defaultPrevented || event.button !== 0) return;
        const input = getInput(event.currentTarget, event.target);
        if (!input) return;
        input.focus();
        state?.open(null, 'manual');
      }}
    />
  );
}
function Remove({ option, slot }: { option: Option; slot?: string | null }) {
  const { removeValue, labels, disabled } = useMultiSelect();
  const presentation = usePresentation();
  const id = useId();
  const button = (
    <Button
      id={id}
      slot={slot}
      type="button"
      variant="ghost"
      size="icon-xs"
      isDisabled={disabled}
      aria-label={labels.remove(option.label)}
      data-slot="combobox-chip-remove"
      data-multi-select-value={`${typeof option.value}:${option.value}`}
      onPress={() => removeValue(option.value)}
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
  if (presentation === 'trigger')
    return <ButtonContext.Provider value={null}>{button}</ButtonContext.Provider>;
  return button;
}
export function MultiSelectChipList({
  max,
  children,
}: {
  max?: number;
  children?: (option: Option) => React.ReactNode;
}) {
  const { value, labels, selectedOptions: selected, removeValue } = useMultiSelect();
  const visible = max === undefined ? value.length : Math.min(value.length, Math.max(0, max));
  return (
    <div data-slot="multi-select-chip-list" className="contents">
      <ComboboxValue<Option> className="contents">
        {() => (
          <TagGroup
            aria-label={labels.placeholder}
            className="contents"
            data-slot="combobox-chip-list"
            onRemove={(keys) => {
              const removed = value.find((item) => keys.has(optionKey(item)));
              if (removed !== undefined) removeValue(removed);
            }}
          >
            <TagList className="contents" items={selected.slice(0, visible)}>
              {(option) => (
                <ComboboxChip
                  id={optionKey(option.value)}
                  textValue={option.label}
                  className="max-w-full min-w-0"
                  showRemove={false}
                >
                  <span className="max-w-full min-w-0 truncate">
                    {children ? children(option) : option.label}
                  </span>
                  <Remove slot={null} option={option} />
                </ComboboxChip>
              )}
            </TagList>
          </TagGroup>
        )}
      </ComboboxValue>
      {value.length > visible && (
        <Badge variant="secondary">{labels.overflow(value.length - visible)}</Badge>
      )}
    </div>
  );
}
export function MultiSelectInput(props: React.ComponentProps<'input'>) {
  const { labels, invalid, value, removeValue } = useMultiSelect();
  return (
    <ComboboxChipsInput
      placeholder={labels.searchPlaceholder}
      aria-invalid={invalid || undefined}
      {...props}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event);
        if (event.defaultPrevented) return;
        // React Aria does not check for IME composition: an Enter that commits a composition
        // must not select the active option.
        if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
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
export function MultiSelectTrigger({
  children,
  className,
  disabled,
  tabIndex,
  ...props
}: React.ComponentProps<'button'>) {
  const { disabled: rootDisabled, invalid } = useMultiSelect();
  return (
    <SelectTrigger
      {...(props as React.ComponentProps<typeof SelectTrigger>)}
      className={cn(
        'data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40',
        className
      )}
      isDisabled={rootDisabled || disabled}
      excludeFromTabOrder={tabIndex === -1}
      // React Aria's Button filters out aria-invalid, so it is applied through the DOM render hook.
      render={(domProps) => (
        <button
          {...domProps}
          {...{ 'aria-invalid': props['aria-invalid'] ?? (invalid || undefined) }}
        />
      )}
      data-slot="multi-select-trigger"
      data-invalid={invalid || undefined}
    >
      {children}
    </SelectTrigger>
  );
}
export function MultiSelectValue({ children }: { children?: (option: Option) => React.ReactNode }) {
  const { value, labels, selectedOptions } = useMultiSelect();
  return (
    <SelectValue data-slot="multi-select-value" className="min-w-0 overflow-hidden">
      {() =>
        value.length ? (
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
        )
      }
    </SelectValue>
  );
}
export function MultiSelectContent({ children, ...props }: React.ComponentProps<'div'>) {
  const presentation = usePresentation();
  const { contains } = useFilter({ sensitivity: 'base' });
  const search = useSearch();
  if (presentation === 'trigger')
    return (
      <SelectPopover {...props} data-slot="multi-select-content">
        <Autocomplete filter={contains} inputValue={search.value} onInputChange={search.onChange}>
          {children}
        </Autocomplete>
      </SelectPopover>
    );
  return (
    <ComboboxContent {...props} data-slot="multi-select-content">
      {children}
    </ComboboxContent>
  );
}
export function MultiSelectSearch(props: React.ComponentProps<'input'>) {
  const { labels } = useMultiSelect();
  const { 'aria-label': ariaLabel, placeholder, ...inputProps } = props;
  return (
    <div data-slot="multi-select-search">
      <SearchField
        aria-label={ariaLabel ?? labels.searchPlaceholder}
        autoFocus
        data-slot="multi-select-search-field"
        className="p-1 pb-0"
      >
        <InputGroup>
          <InputGroupInput
            {...inputProps}
            onKeyDownCapture={(event) => {
              inputProps.onKeyDownCapture?.(event);
              if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229))
                event.stopPropagation();
            }}
            data-slot="multi-select-search-input"
            placeholder={placeholder ?? labels.searchPlaceholder}
            className="[&::-webkit-search-cancel-button]:hidden"
          />
          <InputGroupAddon>
            <IconPlaceholder
              lucide="SearchIcon"
              tabler="IconSearch"
              hugeicons="SearchIcon"
              phosphor="MagnifyingGlassIcon"
              remixicon="RiSearchLine"
              className="size-4 shrink-0 opacity-50"
            />
          </InputGroupAddon>
        </InputGroup>
      </SearchField>
    </div>
  );
}
export function MultiSelectList({ children }: { children: (option: Option) => React.ReactNode }) {
  const presentation = usePresentation();
  const { options } = useMultiSelect();
  const grouped = options.some((item) => item.group !== undefined);
  const groups = Array.from(new Set(options.map((item) => item.group ?? ''))).map((group) => ({
    id: groupKey(group),
    label: group,
    children: options.filter((item) => (item.group ?? '') === group),
  }));
  if (presentation === 'trigger') {
    return (
      <SelectList data-slot="multi-select-list" items={grouped ? groups : options}>
        {(item: Option | (typeof groups)[number]) =>
          'children' in item ? (
            <ListBoxSection id={item.id} items={item.children} data-slot="multi-select-group">
              <Header
                className="px-2 py-1.5 text-xs text-muted-foreground"
                data-slot="multi-select-label"
              >
                {item.label}
              </Header>
              <Collection items={item.children}>{children}</Collection>
            </ListBoxSection>
          ) : (
            children(item)
          )
        }
      </SelectList>
    );
  }
  return (
    <ComboboxList data-slot="multi-select-list" items={grouped ? groups : options}>
      {(item: Option | (typeof groups)[number]) =>
        'children' in item ? (
          <ListBoxSection id={item.id} items={item.children} data-slot="multi-select-group">
            <Header
              className="px-2 py-1.5 text-xs text-muted-foreground"
              data-slot="multi-select-label"
            >
              {item.label}
            </Header>
            <Collection items={item.children}>{children}</Collection>
          </ListBoxSection>
        ) : (
          children(item)
        )
      }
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
  const presentation = usePresentation();
  const props = {
    id: optionKey(option.value),
    textValue: option.label,
    'data-slot': 'multi-select-item',
  };
  return presentation === 'trigger' ? (
    <SelectItem {...props}>
      <CaptureListState />
      {children ?? option.label}
    </SelectItem>
  ) : (
    <ComboboxItem {...props}>{children ?? option.label}</ComboboxItem>
  );
}
export function MultiSelectEmpty() {
  const { labels, loading, options } = useMultiSelect();
  const { value } = useSearch();
  const { contains } = useFilter({ sensitivity: 'base' });
  const presentation = usePresentation();
  if (!loading && options.some((option) => contains(option.label, value))) return null;
  const text = loading ? labels.loading : labels.empty;
  return presentation === 'trigger' ? (
    <SelectEmpty className="flex" role="status" data-slot="multi-select-empty">
      {text}
    </SelectEmpty>
  ) : (
    <ComboboxEmpty className="flex" role="status" data-slot="multi-select-empty">
      {text}
    </ComboboxEmpty>
  );
}
export function MultiSelectGroup({
  items,
  ...props
}: React.ComponentProps<'div'> & { items?: readonly Option[] }) {
  const presentation = usePresentation();
  return presentation === 'trigger' ? (
    <SelectGroup {...props} items={items} data-slot="multi-select-group" />
  ) : (
    <ComboboxGroup {...props} items={items} data-slot="multi-select-group" />
  );
}
export function MultiSelectLabel(props: React.ComponentProps<'div'>) {
  const presentation = usePresentation();
  return presentation === 'trigger' ? (
    <SelectLabel {...props} data-slot="multi-select-label" />
  ) : (
    <ComboboxLabel {...props} data-slot="multi-select-label" />
  );
}
export function MultiSelectClear() {
  const { value, setValue, labels, disabled } = useMultiSelect();
  return (
    <ButtonContext.Provider value={null}>
      <Button
        data-slot="multi-select-clear"
        type="button"
        variant="ghost"
        isDisabled={disabled || !value.length}
        onPress={() => setValue([])}
      >
        {labels.clear}
      </Button>
    </ButtonContext.Provider>
  );
}
export function MultiSelectSelectedList({
  children,
}: {
  children?: (option: Option) => React.ReactNode;
}) {
  const { selectedOptions } = useMultiSelect();
  return (
    <ButtonContext.Provider value={null}>
      <div data-slot="multi-select-selected-list" className="flex flex-wrap gap-1">
        {selectedOptions.map((option) => (
          <Badge key={`${typeof option.value}:${option.value}`} variant="secondary">
            <span className="min-w-0 truncate">{children ? children(option) : option.label}</span>
            <Remove option={option} />
          </Badge>
        ))}
      </div>
    </ButtonContext.Provider>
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
