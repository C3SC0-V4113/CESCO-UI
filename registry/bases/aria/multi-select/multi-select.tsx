'use client';

import { cn } from 'cn';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ComponentProps,
  type ContextType,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  Autocomplete,
  ButtonContext,
  Collection,
  ComboBoxStateContext,
  Header,
  ListBoxLoadMoreItem,
  ListBoxSection,
  ListLayout,
  ListStateContext,
  SearchField,
  TagGroup,
  TagList,
  Virtualizer,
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
  MultiSelectBulkContent,
  MultiSelectLoadMore,
  MultiSelectLoadingRow,
  MultiSelectRoot as SharedRoot,
  useBulkRow,
  useMultiSelect,
  useLoadMoreRequest,
  useMultiSelectSearchOwner,
  useMultiSelectTagInput,
  type MultiSelectBaseProps,
  type MultiSelectBulkState,
  type MultiSelectFreeTagProps,
  type MultiSelectInternalProps,
  type MultiSelectNoFreeTagProps,
  type MultiSelectOption,
  type MultiSelectRootProps,
  type MultiSelectValue as Value,
} from '@/registry/shared/components/multi-select';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import {
  CREATE_KEY,
  MultiSelectSearchProvider,
  VisibleOptionsProvider,
  bulkItemTarget,
  bulkKey,
  bulkRowStatus,
  createItemQuery,
  RETRY_KEY,
  isActionItem,
  isBulkItem,
  isCreateItem,
  isRetryItem,
  makeBulkItem,
  makeRetryItem,
  useRemScale,
  parseBulkKey,
  useMultiSelectSearch,
  visibleOptions,
} from '@/registry/shared/lib/multi-select-search';

export { MultiSelectLoadMore, useMultiSelect };
export type {
  MultiSelectFreeTagProps,
  MultiSelectLabels,
  MultiSelectOption,
  MultiSelectRootProps,
} from '@/registry/shared/components/multi-select';

type Option = MultiSelectOption<Value>;
interface ListGroup {
  id: string;
  label: string;
  children: Option[];
  /** A synthetic group of action rows: Create, or the Select all row. */
  actions?: 'create' | 'bulk';
}
type ListItem = Option | ListGroup;
// What the list renders and who filters it. In 'library' mode React Aria filters the options by
// their text. Otherwise the provider hands over exactly the rows to show (consumer-owned options,
// or local filtering that keeps the Create row), and React Aria must not filter again.
interface ListModel {
  items: ListItem[];
  rowCount: number;
  filtering: 'library' | 'controlled';
}
const ListModelContext = createContext<ListModel | null>(null);
function useListModel() {
  const model = useContext(ListModelContext);
  if (!model) throw new Error('Multi-select list requires MultiSelectRoot');
  return model;
}
type ComboBoxStateValue = NonNullable<ContextType<typeof ComboBoxStateContext>>;
type ListStateValue = NonNullable<ContextType<typeof ListStateContext>>;
type Presentation = 'chips' | 'trigger';
const PresentationContext = createContext<Presentation>('chips');
const optionKey = (value: Value) =>
  `multi-select-option:${typeof value}:${encodeURIComponent(String(value))}`;
const groupKey = (value: string) => `multi-select-group:${encodeURIComponent(value)}`;
function useSearch() {
  const { query, onSearchChange } = useMultiSelectSearch();
  return { value: query, onChange: onSearchChange };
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

interface ListModelInput {
  options: readonly Option[];
  query: string;
  matches: (text: string, query: string) => boolean;
  createItem: Option | null;
  /** The Retry row of a failed page. */
  retryItem: Option | null;
  /** A virtual list lays out every section header, so action rows are top-level options. */
  flatActions: boolean;
  /** Filter the options here (needed to keep the Create row) instead of in React Aria. */
  filterLocally: boolean;
  filtering: ListModel['filtering'];
  actionsLabel: string;
  bulkActionsLabel: string;
  /** Rows of the Select all and group toggle parts, already hidden while loading or empty. */
  selectAllItem: Option | null;
  groupSelect: boolean;
  visible: readonly Option[];
}

// The rows to show: the options (filtered here when Create is on), grouped like the options, plus
// the Create row, alone in an "Actions" group when options are grouped.
function buildListModel(input: ListModelInput): ListModel {
  const {
    options,
    query,
    matches,
    createItem,
    retryItem,
    flatActions,
    filterLocally,
    filtering,
    actionsLabel,
    bulkActionsLabel,
    selectAllItem,
    groupSelect,
    visible: visibleRows,
  } = input;
  const visible = filterLocally
    ? options.filter((option) => matches(option.label, query))
    : options;
  const grouped = options.some((item) => item.group !== undefined);
  const actionRows = [...(createItem ? [createItem] : []), ...(retryItem ? [retryItem] : [])];
  const actions: ListGroup[] =
    actionRows.length > 0 && !flatActions
      ? [
          {
            id: 'multi-select-actions',
            label: actionsLabel,
            children: actionRows,
            actions: 'create',
          },
        ]
      : [];
  const bulkActions: ListGroup[] =
    grouped && selectAllItem && !flatActions
      ? [
          {
            id: 'multi-select-bulk-actions',
            label: bulkActionsLabel,
            children: [selectAllItem],
            actions: 'bulk',
          },
        ]
      : [];
  const items: ListItem[] = grouped
    ? [
        ...bulkActions,
        ...(flatActions && selectAllItem ? [selectAllItem] : []),
        ...Array.from(new Set(visible.map((item) => item.group ?? ''))).map((group) => ({
          id: groupKey(group),
          label: group,
          children: [
            // A group toggle is the first row of a group that has a visible option.
            ...(groupSelect &&
            group !== '' &&
            visibleRows.some((item) => (item.group ?? '') === group)
              ? [makeBulkItem({ kind: 'group', group }, group)]
              : []),
            ...visible.filter((item) => (item.group ?? '') === group),
          ],
        })),
        ...actions,
        ...(flatActions ? actionRows : []),
      ]
    : [...(selectAllItem ? [selectAllItem] : []), ...visible, ...actionRows];
  return { items, rowCount: visible.length + (createItem ? 1 : 0), filtering };
}

// A bulk row is disabled when it has nothing to act on, or the limit is full and it would only add.
function bulkDisabledKeys(
  items: readonly ListItem[],
  visible: readonly Option[],
  state: ReturnType<typeof useMultiSelect>
) {
  const rows = items.flatMap((entry) => ('children' in entry ? entry.children : [entry]));
  return rows.flatMap((row) => {
    const target = isBulkItem(row) ? parseBulkKey(bulkKeyOf(row)) : null;
    if (!target) return [];
    const scope =
      target.kind === 'group'
        ? visible.filter((item) => (item.group ?? '') === target.group)
        : visible;
    const status = bulkRowStatus(scope, state.value, state.maxSelected);
    return status.disabled ? [bulkKey(target)] : [];
  });
}
const bulkKeyOf = (item: Option) => String(item.value).slice(1);

// The action rows (bulk, Retry, Create) are never part of the selection: pressing one runs its
// action and leaves the list and the search text as they are. True when `next` held one.
function runActionRow(
  next: readonly (string | number)[],
  {
    state,
    visible,
    createFromList,
  }: {
    state: ReturnType<typeof useMultiSelect>;
    visible: readonly Option[];
    createFromList: () => void;
  }
) {
  const bulk = next.map((key) => parseBulkKey(String(key))).find((target) => target !== null);
  if (bulk) {
    state.toggleGroup(
      bulk.kind === 'group' ? visible.filter((item) => (item.group ?? '') === bulk.group) : visible
    );
    return true;
  }
  if (next.some((key) => String(key) === RETRY_KEY)) {
    state.loadMore();
    return true;
  }
  if (next.some((key) => String(key) === CREATE_KEY)) {
    createFromList();
    return true;
  }
  return false;
}

// The rows that cannot be pressed: Create while it runs, idle bulk rows, disabled options, and the
// options left out once the selection limit is reached.
function disabledRowKeys(
  state: ReturnType<typeof useMultiSelect>,
  model: ListModel,
  visible: readonly Option[]
) {
  const full = state.maxSelected !== undefined && state.value.length >= state.maxSelected;
  return [
    ...(state.creating ? [CREATE_KEY] : []),
    ...bulkDisabledKeys(model.items, visible, state),
    ...state.options
      .filter((item) => item.disabled || (full && !state.value.includes(item.value)))
      .map((item) => optionKey(item.value)),
  ];
}

// The list model of the root state: which rows exist, who filters them and where the actions go.
// It is memoized on what it reads, so an update that changes none of it (a page starting to load,
// the selection) keeps every row object and React Aria keeps its cached rows.
function useListModelFor(
  state: ReturnType<typeof useMultiSelect>,
  {
    query,
    matches,
    createItem,
    visible,
  }: {
    query: string;
    matches: (text: string, query: string) => boolean;
    createItem: Option | null;
    visible: readonly Option[];
  }
) {
  const { options, loading, bulkParts, virtualized, creatable, filter: filterOption } = state;
  const hasRetry = state.paging?.error === true && !state.paging.loading && !loading;
  const { retry, selectAll, actions, bulkActions } = state.labels;
  return useMemo(() => {
    const bulkReady = !loading && visible.length > 0;
    const bulkActive = bulkParts.selectAll || bulkParts.groupSelect;
    return buildListModel({
      options,
      query,
      matches,
      createItem,
      retryItem: hasRetry ? makeRetryItem(retry) : null,
      flatActions: virtualized,
      filterLocally: filterOption && (creatable || bulkActive || hasRetry),
      filtering: filterOption && !creatable && !bulkActive && !hasRetry ? 'library' : 'controlled',
      actionsLabel: actions,
      bulkActionsLabel: bulkActions,
      selectAllItem:
        bulkReady && bulkParts.selectAll ? makeBulkItem({ kind: 'all' }, selectAll) : null,
      groupSelect: bulkReady && bulkParts.groupSelect,
      visible,
    });
  }, [
    options,
    loading,
    bulkParts,
    virtualized,
    creatable,
    filterOption,
    hasRetry,
    retry,
    selectAll,
    actions,
    bulkActions,
    query,
    matches,
    createItem,
    visible,
  ]);
}

function Provider({ children, presentation }: { children: ReactNode; presentation: Presentation }) {
  const state = useMultiSelect();
  const { query, onSearchChange, selectFromList, createItem, createFromList, queryRevision } =
    useMultiSelectSearchOwner();
  const { contains } = useFilter({ sensitivity: 'base' });
  const visible = useMemo(
    () => visibleOptions(state.options, query, state.filter, contains),
    [state.options, query, state.filter, contains]
  );
  const { setVisibleOptions } = state;
  useEffect(() => setVisibleOptions(visible), [setVisibleOptions, visible]);
  const searchContext = useMemo(
    () => ({ query, onSearchChange, queryRevision }),
    [query, onSearchChange, queryRevision]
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
    if (runActionRow(next, { state, visible, createFromList })) return;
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
  const listModel = useListModelFor(state, { query, matches: contains, createItem, visible });
  const disabledKeys = disabledRowKeys(state, listModel, visible);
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
        items={listModel.filtering === 'controlled' ? listModel.items : undefined}
        allowsEmptyCollection
      >
        <CaptureComboBoxState stateRef={comboBoxStateRef} />
        {children}
      </Combobox>
    );
  return (
    <MultiSelectSearchProvider value={searchContext}>
      <VisibleOptionsProvider value={visible}>
        <ListModelContext.Provider value={listModel}>
          <ListStateRefContext.Provider value={listStateRef}>
            {control}
          </ListStateRefContext.Provider>
        </ListModelContext.Provider>
      </VisibleOptionsProvider>
    </MultiSelectSearchProvider>
  );
}

type RootImplProps<T extends Value> = MultiSelectInternalProps<T> & { children: ReactNode };

function RootImpl<T extends Value>({
  children,
  presentation = 'chips',
  ...props
}: RootImplProps<T>) {
  return (
    <SharedRoot {...props} presentation={presentation}>
      <PresentationContext.Provider value={presentation}>
        <Provider presentation={presentation}>{children}</Provider>
      </PresentationContext.Provider>
    </SharedRoot>
  );
}

export function MultiSelectRoot<T extends Value = string>(props: MultiSelectRootProps<T>) {
  return <RootImpl {...(props as RootImplProps<T>)} />;
}

export function MultiSelectChips(props: ComponentProps<'div'>) {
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
      {...(props as ComponentProps<typeof ComboboxChips>)}
      data-slot="multi-select-chips"
      onPointerDown={(event) => {
        props.onPointerDown?.(event as ReactPointerEvent<HTMLDivElement>);
        if (event.defaultPrevented || event.pointerType === 'touch' || event.button !== 0) return;
        const input = getInput(event.currentTarget, event.target);
        if (input && event.target !== input) event.preventDefault();
      }}
      onClick={(event) => {
        props.onClick?.(event as ReactMouseEvent<HTMLDivElement>);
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
  // Hidden with the rest of the field while the popup is open: not focusable either.
  const popupOpen = useContext(ComboBoxStateContext)?.isOpen ?? false;
  const button = (
    <Button
      id={id}
      excludeFromTabOrder={popupOpen}
      // Pressing it must not pull focus out of the input, or the list would close mid-press.
      preventFocusOnPress={popupOpen}
      slot={slot}
      type="button"
      variant="ghost"
      size="icon-xs"
      isDisabled={disabled}
      aria-label={labels.remove(option.label)}
      data-slot="combobox-chip-remove"
      data-multi-select-value={`${typeof option.value}:${option.value}`}
      onPress={() => removeValue(option.value, !popupOpen)}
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
// The label and the Remove button of a chip.
function ChipBody({ option, children }: { option: Option; children?: ReactNode }) {
  return (
    <>
      <span className="max-w-full min-w-0 truncate">{children ?? option.label}</span>
      <Remove slot={null} option={option} />
    </>
  );
}

export function MultiSelectChipList({
  max,
  children,
}: {
  max?: number;
  children?: (option: Option) => ReactNode;
}) {
  const { value, labels, selectedOptions: selected, removeValue } = useMultiSelect();
  const visible = max === undefined ? value.length : Math.min(value.length, Math.max(0, max));
  // While the popup is open the field is hidden from assistive technology, so its tag group (which
  // keeps tab stops of its own) gives way to plain chips: pressable, but nothing focusable.
  const popupOpen = useContext(ComboBoxStateContext)?.isOpen ?? false;
  return (
    <div data-slot="multi-select-chip-list" className="contents">
      {popupOpen ? (
        selected.slice(0, visible).map((option) => (
          <span
            key={optionKey(option.value)}
            data-slot="combobox-chip"
            // Keeps focus in the input when the chip is pressed (label or Remove), so the list stays open.
            onMouseDownCapture={(event) => event.preventDefault()}
            className="flex h-[calc(--spacing(5.25))] w-fit max-w-full min-w-0 items-center justify-center gap-1 rounded-sm bg-muted px-1.5 text-xs font-medium whitespace-nowrap text-foreground has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-data-[slot=combobox-chip-remove]:pr-0"
          >
            <ChipBody option={option}>{children?.(option)}</ChipBody>
          </span>
        ))
      ) : (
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
                    <ChipBody option={option}>{children?.(option)}</ChipBody>
                  </ComboboxChip>
                )}
              </TagList>
            </TagGroup>
          )}
        </ComboboxValue>
      )}
      {value.length > visible && (
        <Badge variant="secondary">{labels.overflow(value.length - visible)}</Badge>
      )}
    </div>
  );
}
// React Aria leaves PageUp and PageDown to the browser in an input, which scrolls the page. The
// popover closes on any page scroll, so a page key would dismiss the list it should move in. Only
// while the popup is open: a closed input keeps the browser's behavior.
function keepPageStill(event: { key: string; preventDefault: () => void }, open: boolean) {
  if (open && (event.key === 'PageDown' || event.key === 'PageUp')) event.preventDefault();
}

export function MultiSelectInput(props: ComponentProps<'input'>) {
  const { labels, invalid, value, removeValue } = useMultiSelect();
  const tags = useMultiSelectTagInput();
  const open = useContext(ComboBoxStateContext)?.isOpen ?? false;
  return (
    <ComboboxChipsInput
      placeholder={labels.searchPlaceholder}
      aria-invalid={invalid || undefined}
      {...props}
      onPaste={(event) => {
        props.onPaste?.(event);
        if (!event.defaultPrevented) tags?.onPaste(event);
      }}
      onInput={(event) => {
        props.onInput?.(event);
        tags?.onInput(event);
      }}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event);
        if (event.defaultPrevented) return;
        // React Aria does not check for IME composition: an Enter that commits a composition
        // must not select the active option.
        if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
          event.stopPropagation();
          return;
        }
        keepPageStill(event, open);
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
export function MultiSelectTrigger({
  children,
  className,
  disabled,
  tabIndex,
  ...props
}: ComponentProps<'button'>) {
  const { disabled: rootDisabled, invalid } = useMultiSelect();
  return (
    <SelectTrigger
      {...(props as ComponentProps<typeof SelectTrigger>)}
      className={cn(
        'data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40',
        className
      )}
      isDisabled={rootDisabled || disabled}
      excludeFromTabOrder={tabIndex === -1}
      data-slot="multi-select-trigger"
      data-invalid={invalid || undefined}
    >
      {children}
    </SelectTrigger>
  );
}
export function MultiSelectValue({ children }: { children?: (option: Option) => ReactNode }) {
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
export function MultiSelectContent({ children, ...props }: ComponentProps<'div'>) {
  const presentation = usePresentation();
  const { contains } = useFilter({ sensitivity: 'base' });
  const search = useSearch();
  const model = useListModel();
  const { virtualized, paging } = useMultiSelect();
  // A virtual or paged list takes the room the search field and the loading row leave.
  const className = cn(
    (virtualized || paging) && 'flex flex-col',
    // The popup's enter and exit motion belongs to the item: honor reduced motion here.
    'motion-reduce:animate-none! motion-reduce:transition-none!',
    props.className
  );
  if (presentation === 'trigger')
    return (
      <SelectPopover {...props} className={className} data-slot="multi-select-content">
        <Autocomplete
          filter={model.filtering === 'library' ? contains : undefined}
          inputValue={search.value}
          onInputChange={search.onChange}
        >
          {children}
        </Autocomplete>
      </SelectPopover>
    );
  return (
    <ComboboxContent {...props} className={className} data-slot="multi-select-content">
      <MultiSelectLoadingRow />
      {children}
    </ComboboxContent>
  );
}
export function MultiSelectSearch(props: ComponentProps<'input'>) {
  const { labels } = useMultiSelect();
  const { 'aria-label': ariaLabel, placeholder, ...inputProps } = props;
  return (
    <>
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
                keepPageStill(event, true);
                if (
                  event.key === 'Enter' &&
                  (event.nativeEvent.isComposing || event.keyCode === 229)
                )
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
      <MultiSelectLoadingRow />
    </>
  );
}
interface RowRenderers {
  children: (option: Option) => ReactNode;
  createItem?: (item: Option) => ReactNode;
  selectAllItem?: (item: Option) => ReactNode;
  groupToggleItem?: (item: Option) => ReactNode;
}

// One entry renderer for the plain and the virtual list: sections, options and action rows.
// React Aria caches the rows it built for each option object, so a row asks for the latest
// renderers through context: a closure that changed reaches the mounted rows, and a stable one
// (declared outside the component, or in `useCallback`) renders nothing again for a paging update.
const RowRenderersContext = createContext<RowRenderers | null>(null);
function useRowRenderers({ children, createItem, selectAllItem, groupToggleItem }: RowRenderers) {
  return useMemo(
    () => ({ children, createItem, selectAllItem, groupToggleItem }),
    [children, createItem, selectAllItem, groupToggleItem]
  );
}
function EntryRow({ item }: { item: Option }) {
  const renderers = useContext(RowRenderersContext);
  if (!renderers) throw new Error('Multi-select rows require a multi-select list');
  const { children, createItem, selectAllItem, groupToggleItem } = renderers;
  return isBulkItem(item) ? (
    bulkItemTarget(item)?.kind === 'group' ? (
      (groupToggleItem?.(item) ?? <MultiSelectGroupToggle key={bulkKeyOf(item)} item={item} />)
    ) : (
      (selectAllItem?.(item) ?? <MultiSelectSelectAll key={bulkKeyOf(item)} item={item} />)
    )
  ) : isRetryItem(item) ? (
    <MultiSelectRetry key={RETRY_KEY} item={item} />
  ) : isCreateItem(item) ? (
    (createItem?.(item) ?? <MultiSelectCreate key={CREATE_KEY} item={item} />)
  ) : (
    children(originalOf(item))
  );
}
const renderRow = (item: Option) => <EntryRow item={item} />;
const renderEntry = (item: ListItem) =>
  'children' in item ? (
    <ListBoxSection key={item.id} id={item.id} items={item.children} data-slot="multi-select-group">
      <Header
        className={
          item.actions || item.children.some(isBulkItem)
            ? 'sr-only'
            : 'px-2 py-1.5 text-xs text-muted-foreground'
        }
        data-slot="multi-select-label"
      >
        {item.label}
      </Header>
      <Collection items={item.children}>{renderRow}</Collection>
    </ListBoxSection>
  ) : (
    renderRow(item)
  );

export function MultiSelectList({
  children,
  createItem,
  selectAllItem,
  groupToggleItem,
  hasSelectAll = false,
  hasGroupToggle = false,
}: {
  children: (option: Option) => ReactNode;
  /** Customize the Create row. Defaults to `<MultiSelectCreate item={item} />`. */
  createItem?: (item: Option) => ReactNode;
  /** Customize the Select all row. Defaults to `<MultiSelectSelectAll item={item} />`. */
  selectAllItem?: (item: Option) => ReactNode;
  /** Customize the group toggle rows. Defaults to `<MultiSelectGroupToggle item={item} />`. */
  groupToggleItem?: (item: Option) => ReactNode;
  /** Adds a Select all / Deselect all row on top of the list. */
  hasSelectAll?: boolean;
  /** Turns each group header into a tri-state toggle for the options of the group. */
  hasGroupToggle?: boolean;
}) {
  const { registerBulkParts } = useMultiSelect();
  useEffect(() => {
    return registerBulkParts({ selectAll: hasSelectAll, groupSelect: hasGroupToggle });
  }, [registerBulkParts, hasSelectAll, hasGroupToggle]);
  const renderers = useRowRenderers({ children, createItem, selectAllItem, groupToggleItem });
  return <ListBody renderers={renderers} />;
}

const optionId = (item: Option) =>
  isBulkItem(item)
    ? bulkKeyOf(item)
    : isRetryItem(item)
      ? RETRY_KEY
      : isCreateItem(item)
        ? CREATE_KEY
        : optionKey(item.value);
// React Aria keys a dynamic collection by `id`. Rows carry the id their element uses, so a list
// that is replaced (a new search, another page) updates its rows instead of renaming them. The
// action rows are ours and keep their identity; the consumer's options are copied.
function identify(entry: ListItem): ListItem {
  if ('children' in entry) return { ...entry, children: entry.children.map(identifyOption) };
  return identifyOption(entry);
}
// The consumer's options keep one identified copy for as long as they live: the collection caches
// rows by object, so an update that leaves the options alone renders none of them again.
const identifiedOptions = new WeakMap<Option, Option>();
const originalOptions = new WeakMap<Option, Option>();
function identifyOption(option: Option): Option {
  const id = optionId(option);
  if (isActionItem(option)) return Object.assign(option, { id });
  const known = identifiedOptions.get(option);
  if (known) return known;
  const identified: Option = Object.assign({}, option, { id });
  identifiedOptions.set(option, identified);
  originalOptions.set(identified, option);
  return identified;
}
// The consumer's render function gets the option it passed, not the copy with the id.
const originalOf = (option: Option) => originalOptions.get(option) ?? option;

// The sentinel at the end of the list: reaching it asks for the next page.
function LoadMoreSentinel() {
  const { options, paging } = useMultiSelect();
  const { value: query } = useSearch();
  const { request } = useLoadMoreRequest(`${options.length}:${options[0]?.value}:${query}`);
  if (!paging?.hasMore || paging.error) return null;
  return <ListBoxLoadMoreItem isLoading={paging.loading} onLoadMore={request} />;
}

// The list of the plain and the virtual part: the rows, then the load-more sentinel.
function ListBody({ renderers, maxHeight }: { renderers: RowRenderers; maxHeight?: number }) {
  const presentation = usePresentation();
  const model = useListModel();
  const { value, maxSelected, creating } = useMultiSelect();
  const items = useMemo(() => model.items.map(identify), [model.items]);
  const List = presentation === 'trigger' ? SelectList : ComboboxList;
  return (
    <RowRenderersContext value={renderers}>
      <List
        data-slot="multi-select-list"
        className={
          maxHeight === undefined
            ? 'min-h-0'
            : 'max-h-(--list-max-height) min-h-0 p-0 data-empty:p-0'
        }
        style={
          maxHeight === undefined
            ? undefined
            : ({ '--list-max-height': `${maxHeight}px` } as CSSProperties)
        }
      >
        <Collection items={items} dependencies={[value, maxSelected, creating]}>
          {renderEntry}
        </Collection>
        <LoadMoreSentinel />
      </List>
    </RowRenderersContext>
  );
}

export interface MultiSelectVirtualListProps extends Omit<RowRenderers, 'groupToggleItem'> {
  /**
   * Height of every row, in px at the default 16px text size. It grows with a larger default text
   * size. @default 32
   */
  itemSize?: number;
  /** Largest height of the list, in px at the default text size. @default 252 */
  maxHeight?: number;
  /** Adds a Select all / Deselect all row on top of the list. */
  hasSelectAll?: boolean;
}

/**
 * The list for very large option sets: React Aria's `Virtualizer` renders only the rows in view,
 * with a fixed row height (`itemSize`). It replaces `MultiSelectList`. Select all acts on every
 * loaded option, rendered or not. Add `MultiSelectLoadMore` for pages.
 */
export function MultiSelectVirtualList({
  children,
  createItem,
  selectAllItem,
  itemSize = 32,
  maxHeight = 252,
  hasSelectAll = false,
}: MultiSelectVirtualListProps) {
  const { registerBulkParts, registerVirtual } = useMultiSelect();
  useEffect(() => {
    return registerBulkParts({ selectAll: hasSelectAll, groupSelect: false });
  }, [registerBulkParts, hasSelectAll]);
  // Action rows become top-level options while the list is virtual: a hidden section header
  // would still take a row of height.
  useEffect(() => registerVirtual(), [registerVirtual]);
  const scale = useRemScale();
  const renderers = useRowRenderers({ children, createItem, selectAllItem });
  const size = itemSize * scale;
  return (
    <Virtualizer
      layout={ListLayout}
      layoutOptions={{ rowSize: size, headingSize: size, loaderSize: 1, padding: 4 }}
    >
      <ListBody renderers={renderers} maxHeight={maxHeight * scale} />
    </Virtualizer>
  );
}

/**
 * The Retry row of a failed page: an option row that acts instead of being selected, like Create.
 * `MultiSelectList` and `MultiSelectVirtualList` render it while `MultiSelectLoadMore` has an error.
 */
export function MultiSelectRetry({ item, children }: { item: Option; children?: ReactNode }) {
  const presentation = usePresentation();
  const props = { id: RETRY_KEY, textValue: item.label, 'data-slot': 'multi-select-retry' };
  const content = children ?? <span className="min-w-0 truncate">{item.label}</span>;
  return presentation === 'trigger' ? (
    <SelectItem {...props}>{content}</SelectItem>
  ) : (
    <ComboboxItem {...props}>{content}</ComboboxItem>
  );
}
export interface MultiSelectCreateState {
  /** The search text the row would create, as typed (trimmed). */
  query: string;
  /** The row text, `labels.create(query)`. */
  label: string;
  /** True while `onCreate` is running. The row is disabled meanwhile. */
  pending: boolean;
}

/**
 * The Create row. It is never selected; activating it asks the root to run `onCreate`. Pass a render
 * function as children to customize it, for example to show a swatch or an icon for the query.
 */
export function MultiSelectCreate({
  item,
  children,
}: {
  item: Option;
  children?: ReactNode | ((state: MultiSelectCreateState) => ReactNode);
}) {
  const presentation = usePresentation();
  const { creating } = useMultiSelect();
  const state = {
    query: createItemQuery(item) ?? item.label,
    label: item.label,
    pending: creating,
  };
  const props = { id: CREATE_KEY, textValue: item.label, 'data-slot': 'multi-select-create' };
  const content = (typeof children === 'function' ? children(state) : children) ?? (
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
  );
  return presentation === 'trigger' ? (
    <SelectItem {...props}>{content}</SelectItem>
  ) : (
    <ComboboxItem {...props}>{content}</ComboboxItem>
  );
}
export interface MultiSelectBulkRowProps {
  item: Option;
  /** Replace the row content. A function receives the tri-state and the action text. */
  children?: ReactNode | ((state: MultiSelectBulkState) => ReactNode);
}

function BulkRow({ item, children }: MultiSelectBulkRowProps) {
  const presentation = usePresentation();
  const { bulk } = useBulkRow(item);
  const props = {
    id: bulkKeyOf(item),
    textValue: bulk.label,
    'data-slot': bulk.kind === 'all' ? 'multi-select-select-all' : 'multi-select-group-toggle',
    'data-state': bulk.state,
  };
  const content = (typeof children === 'function' ? children(bulk) : children) ?? (
    <MultiSelectBulkContent bulk={bulk} />
  );
  return presentation === 'trigger' ? (
    <SelectItem {...props}>{content}</SelectItem>
  ) : (
    <ComboboxItem {...props}>{content}</ComboboxItem>
  );
}

/**
 * The Select all row. Like Create it is an option row that acts instead of being selected: the
 * state is in the accessible name and `data-state` (all, some, none), not in `aria-checked`.
 * `MultiSelectList` renders it for `hasSelectAll`; use it inside `selectAllItem` to customize it.
 */
export function MultiSelectSelectAll(props: MultiSelectBulkRowProps) {
  return <BulkRow {...props} />;
}
/**
 * A group toggle row, the first option of its group. `MultiSelectList` renders it for
 * `hasGroupToggle`; use it inside `groupToggleItem` to customize it.
 */
export function MultiSelectGroupToggle(props: MultiSelectBulkRowProps) {
  return <BulkRow {...props} />;
}
export function MultiSelectItem({ option, children }: { option: Option; children?: ReactNode }) {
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
  const { labels, loading, options, freeTags, creatable } = useMultiSelect();
  const { value } = useSearch();
  const { contains } = useFilter({ sensitivity: 'base' });
  const model = useListModel();
  const presentation = usePresentation();
  // While loading, the loading row says it. Empty means no visible row, Create included.
  if (loading || (freeTags && !creatable)) return null;
  const hasRows =
    model.filtering === 'library'
      ? options.some((option) => contains(option.label, value))
      : model.rowCount > 0;
  if (hasRows) return null;
  const text = labels.empty;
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
}: ComponentProps<'div'> & { items?: readonly Option[] }) {
  const presentation = usePresentation();
  return presentation === 'trigger' ? (
    <SelectGroup {...props} items={items} data-slot="multi-select-group" />
  ) : (
    <ComboboxGroup {...props} items={items} data-slot="multi-select-group" />
  );
}
export function MultiSelectLabel(props: ComponentProps<'div'>) {
  const presentation = usePresentation();
  return presentation === 'trigger' ? (
    <SelectLabel {...props} data-slot="multi-select-label" />
  ) : (
    <ComboboxLabel {...props} data-slot="multi-select-label" />
  );
}
export function MultiSelectClear() {
  const { value, setValue, labels, disabled } = useMultiSelect();
  // Hidden with the rest of the field while the popup is open: not focusable either.
  const popupOpen = useContext(ComboBoxStateContext)?.isOpen ?? false;
  return (
    <ButtonContext.Provider value={null}>
      <Button
        data-slot="multi-select-clear"
        excludeFromTabOrder={popupOpen}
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
  children?: (option: Option) => ReactNode;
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
  const { freeTags, creatable, options, loading } = useMultiSelect();
  // A tags-only input has nothing to list, so it gets no popup, except to show that it is loading.
  if (freeTags && !creatable && options.length === 0 && !loading) return null;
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
  return (
    <RootImpl {...(root as MultiSelectInternalProps<T>)}>
      <MultiSelectDefaultControl
        label={ariaLabel ?? root.labels?.placeholder ?? 'Select options'}
      />
      <MultiSelectPopup />
    </RootImpl>
  );
}
