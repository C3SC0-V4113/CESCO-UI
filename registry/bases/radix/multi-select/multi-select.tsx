'use client';

import { Combobox as ComboboxPrimitive } from '@base-ui/react';
import { cn } from 'cn';
import { useMemo, useRef, useState } from 'react';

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
  MultiSelectLoadingRow,
  MultiSelectRoot as SharedRoot,
  useMultiSelect,
  useMultiSelectSearchOwner,
  useMultiSelectTagInput,
  type MultiSelectBaseProps,
  type MultiSelectFreeTagProps,
  type MultiSelectInternalProps,
  type MultiSelectNoFreeTagProps,
  type MultiSelectOption,
  type MultiSelectRootProps,
  type MultiSelectValue as Value,
} from '@/registry/shared/components/multi-select';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import {
  MultiSelectSearchProvider,
  isCreateItem,
  makeCreateItem,
} from '@/registry/shared/lib/multi-select-search';

import type * as React from 'react';

export type {
  MultiSelectFreeTagProps,
  MultiSelectLabels,
  MultiSelectOption,
  MultiSelectRootProps,
} from '@/registry/shared/components/multi-select';

type Option = MultiSelectOption<Value>;
interface OptionGroup {
  value: string;
  items: Option[];
  actions?: boolean;
}

function Provider({
  children,
  presentation,
}: {
  children: React.ReactNode;
  presentation: 'chips' | 'trigger';
}) {
  const state = useMultiSelect();
  const search = useMultiSelectSearchOwner();
  const { query, onSearchChange, selectFromList, createLabel, createFromList } = search;
  const searchValue = useMemo(() => ({ query, onSearchChange }), [query, onSearchChange]);
  const [open, setOpen] = useState(false);
  const selectionCommitted = useRef(false);
  const { contains } = ComboboxPrimitive.useFilter();
  const selected = state.selectedOptions;
  const grouped = state.options.some((item) => item.group !== undefined);
  // The Create option is a real item of the collection, so arrows and the active descendant reach it.
  const createItem = createLabel === null ? null : makeCreateItem(createLabel);
  const groups: OptionGroup[] = Array.from(
    new Set(state.options.map((item) => item.group ?? ''))
  ).map((group) => ({
    value: group,
    items: state.options.filter((item) => (item.group ?? '') === group),
  }));
  if (grouped && createItem)
    groups.push({ value: state.labels.actions, items: [createItem], actions: true });
  const items = grouped ? groups : createItem ? [...state.options, createItem] : state.options;
  // Without a filter option Base UI keeps its own filtering. With Create the filter must let the
  // Create item through, and it matches like Base UI does by default.
  const filter = !state.filter
    ? null
    : createItem
      ? (item: Option, text: string, toString?: (item: Option) => string) =>
          isCreateItem(item) || contains(toString ? toString(item) : item.label, text)
      : undefined;
  return (
    <MultiSelectSearchProvider value={searchValue}>
      <Combobox
        multiple
        items={items}
        filter={filter}
        inputValue={query}
        open={open}
        onOpenChange={(nextOpen, eventDetails) => {
          // Close after a confirmed selection, so a controlled parent can reject it.
          if (
            !nextOpen &&
            eventDetails.reason === 'item-press' &&
            (presentation !== 'chips' || state.keepSearchOnSelect || !selectionCommitted.current)
          )
            eventDetails.cancel();
          else setOpen(nextOpen);
        }}
        onInputValueChange={(next, eventDetails) => {
          if (eventDetails.isItemPress) {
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
          if (items.some(isCreateItem)) {
            // Never select the Create item: cancel Base UI's own selection, close and clearing, and
            // let the confirmed result decide.
            eventDetails.cancel();
            selectionCommitted.current = false;
            createFromList((cleared) => {
              selectionCommitted.current = true;
              if (presentation === 'chips' && cleared) setOpen(false);
            });
            return;
          }
          const next = [
            ...items.map((item) => item.value),
            ...state.value.filter(
              (value) => !state.options.some((option) => option.value === value)
            ),
          ];
          if (eventDetails.reason === 'item-press') {
            selectionCommitted.current = false;
            selectFromList(next, (queryAtSelection) => {
              selectionCommitted.current = true;
              // Base UI's default: only a selection made from a filtered list closes it.
              if (
                presentation === 'chips' &&
                !state.keepSearchOnSelect &&
                queryAtSelection.trim() !== ''
              )
                setOpen(false);
            });
          } else state.setValue(next);
        }}
      >
        {children}
      </Combobox>
    </MultiSelectSearchProvider>
  );
}

export function MultiSelectRoot<T extends Value = string>({
  children,
  presentation = 'chips',
  ...props
}: MultiSelectRootProps<T>) {
  return (
    <SharedRoot {...(props as MultiSelectInternalProps<T>)} presentation={presentation}>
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
  const tags = useMultiSelectTagInput();
  return (
    <ComboboxChipsInput
      placeholder={labels.searchPlaceholder}
      aria-invalid={invalid || undefined}
      {...props}
      onPaste={(event) => {
        props.onPaste?.(event);
        if (!event.defaultPrevented) tags?.onPaste(event);
      }}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event);
        if (event.defaultPrevented) return;
        if (tags?.onKeyDown(event)) return;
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
export function MultiSelectContent({ children, ...props }: React.ComponentProps<'div'>) {
  return (
    <ComboboxContent {...props} data-slot="multi-select-content">
      <MultiSelectLoadingRow />
      {children}
    </ComboboxContent>
  );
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
export function MultiSelectList({
  children,
  createItem,
}: {
  children: (option: Option) => React.ReactNode;
  /** Customize the Create row. Defaults to `<MultiSelectCreate item={item} />`. */
  createItem?: (item: Option) => React.ReactNode;
}) {
  const { options, labels } = useMultiSelect();
  const grouped = options.some((item) => item.group !== undefined);
  const renderItem = (item: Option) =>
    isCreateItem(item)
      ? (createItem?.(item) ?? <MultiSelectCreate key="multi-select-create" item={item} />)
      : children(item);
  return (
    <ComboboxList data-slot="multi-select-list">
      {grouped
        ? (group: OptionGroup) => (
            <ComboboxGroup key={group.value} items={group.items} data-slot="multi-select-group">
              {group.actions ? (
                <ComboboxLabel data-slot="multi-select-label" className="sr-only">
                  {labels.actions}
                </ComboboxLabel>
              ) : (
                group.value && (
                  <ComboboxLabel data-slot="multi-select-label">{group.value}</ComboboxLabel>
                )
              )}
              <ComboboxCollection>{renderItem}</ComboboxCollection>
            </ComboboxGroup>
          )
        : renderItem}
    </ComboboxList>
  );
}
/** The Create row. It is never selected; activating it asks the root to run `onCreate`. */
export function MultiSelectCreate({
  item,
  children,
}: {
  item: Option;
  children?: React.ReactNode;
}) {
  const { creating } = useMultiSelect();
  return (
    <ComboboxItem
      data-slot="multi-select-create"
      value={item}
      disabled={creating}
      aria-disabled={creating || undefined}
    >
      {children ?? (
        <>
          <IconPlaceholder
            lucide="PlusIcon"
            tabler="IconPlus"
            hugeicons="Add01Icon"
            phosphor="PlusIcon"
            remixicon="RiAddLine"
          />
          <span className="min-w-0 truncate">{item.label}</span>
        </>
      )}
    </ComboboxItem>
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
  return (
    <ComboboxItem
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
  // While loading, the loading row says it.
  if (loading) return null;
  return <ComboboxEmpty data-slot="multi-select-empty">{labels.empty}</ComboboxEmpty>;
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

export type MultiSelectProps<T extends Value = string> = Omit<MultiSelectBaseProps<T>, 'children'> &
  ([string] extends [T] ? MultiSelectFreeTagProps : MultiSelectNoFreeTagProps) & {
    'aria-label'?: string;
  };

export function MultiSelect<T extends Value = string>(props: MultiSelectProps<T>) {
  const { 'aria-label': ariaLabel, ...root } = props;
  const Root = MultiSelectRoot as unknown as (
    props: MultiSelectInternalProps<T> & { children: React.ReactNode }
  ) => React.ReactElement;
  return (
    <Root {...(root as unknown as MultiSelectInternalProps<T>)}>
      <>
        <MultiSelectDefaultControl
          label={ariaLabel ?? root.labels?.placeholder ?? 'Select options'}
        />
        <MultiSelectPopup />
      </>
    </Root>
  );
}
