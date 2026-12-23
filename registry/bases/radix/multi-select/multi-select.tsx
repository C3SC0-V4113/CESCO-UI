'use client';

import { Combobox as ComboboxPrimitive } from '@base-ui/react';
import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react';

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
  MultiSelectBulkContent,
  MultiSelectLoadMoreStatus,
  MultiSelectLoadingRow,
  MultiSelectRoot as SharedRoot,
  useBulkRow,
  useMultiSelect,
  useMultiSelectPaging,
  useMultiSelectSearchOwner,
  useMultiSelectTagInput,
  type BooleanProp,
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
  MultiSelectSearchProvider,
  VisibleOptionsProvider,
  bulkItemTarget,
  createItemQuery,
  isBulkItem,
  isCreateItem,
  VirtualRowProvider,
  makeBulkItem,
  useMultiSelectSearch,
  useVirtualRow,
  visibleOptions,
} from '@/registry/shared/lib/multi-select-search';

export { useMultiSelect };
export type {
  MultiSelectFreeTagProps,
  MultiSelectLabels,
  MultiSelectOption,
  MultiSelectRootProps,
} from '@/registry/shared/components/multi-select';

type Option = MultiSelectOption<Value>;
type Presentation = 'chips' | 'trigger';
// A reserved key for the synthetic Actions group, so it never collides with a real group's name.
const ACTIONS_GROUP_KEY = '\u0000multi-select-actions';
const BULK_GROUP_KEY = '\u0000multi-select-bulk-actions';
const PresentationContext = createContext<Presentation>('chips');
interface OptionGroup {
  value: string;
  items: Option[];
  /** A synthetic group of action rows: Create, or the Select all row. */
  actions?: 'create' | 'bulk';
}

interface ItemsInput {
  options: readonly Option[];
  visible: readonly Option[];
  grouped: boolean;
  createItem: Option | null;
  selectAllItem: Option | null;
  groupSelect: boolean;
}

// The Create and bulk rows are real items of the collection, so arrows and the active descendant
// reach them. Grouped options put a group toggle first in its group, Select all in a leading
// group and Create in a trailing one.
function buildItems(input: ItemsInput): Option[] | OptionGroup[] {
  const { options, visible, grouped, createItem, selectAllItem, groupSelect } = input;
  if (!grouped)
    return [
      ...(selectAllItem ? [selectAllItem] : []),
      ...options,
      ...(createItem ? [createItem] : []),
    ];
  const groups: OptionGroup[] = Array.from(new Set(options.map((item) => item.group ?? ''))).map(
    (group) => {
      const toggle =
        groupSelect && group !== '' && visible.some((item) => (item.group ?? '') === group)
          ? [makeBulkItem({ kind: 'group', group }, group)]
          : [];
      return {
        value: group,
        items: [...toggle, ...options.filter((item) => (item.group ?? '') === group)],
      };
    }
  );
  if (selectAllItem)
    groups.unshift({ value: BULK_GROUP_KEY, items: [selectAllItem], actions: 'bulk' });
  if (createItem) groups.push({ value: ACTIONS_GROUP_KEY, items: [createItem], actions: 'create' });
  return groups;
}

function Provider({
  children,
  presentation,
}: {
  children: ReactNode;
  presentation: 'chips' | 'trigger';
}) {
  const state = useMultiSelect();
  const search = useMultiSelectSearchOwner();
  const {
    query,
    onSearchChange,
    selectFromList,
    createItem,
    createFromList,
    queryRevision,
    isStaleClear,
    armStaleClear,
    disarmStaleClear,
  } = search;
  const searchValue = useMemo(
    () => ({ query, onSearchChange, queryRevision }),
    [query, onSearchChange, queryRevision]
  );
  const [open, setOpen] = useState(false);
  const selectionCommitted = useRef(false);
  const { contains } = ComboboxPrimitive.useFilter();
  const selected = state.selectedOptions;
  const grouped = state.options.some((item) => item.group !== undefined);
  // "Visible" is what the search leaves on screen: it is what the bulk rows and helpers act on.
  const visible = useMemo(
    () => visibleOptions(state.options, query, state.filter, contains),
    [state.options, query, state.filter, contains]
  );
  const { setVisibleOptions } = state;
  useEffect(() => setVisibleOptions(visible), [setVisibleOptions, visible]);
  const bulkReady = !state.loading && visible.length > 0;
  const selectAllItem =
    bulkReady && state.bulkParts.selectAll
      ? makeBulkItem({ kind: 'all' }, state.labels.selectAll)
      : null;
  const bulkActive = state.bulkParts.selectAll || state.bulkParts.groupSelect;
  const items = buildItems({
    options: state.options,
    visible,
    grouped,
    createItem,
    selectAllItem,
    groupSelect: bulkReady && state.bulkParts.groupSelect,
  });
  const runBulk = (group: string | undefined) =>
    state.toggleGroup(
      group === undefined ? visible : visible.filter((item) => (item.group ?? '') === group)
    );
  // Without a filter option Base UI keeps its own filtering. With Create the filter must let the
  // Create item through, and it matches like Base UI does by default.
  const filter = !state.filter
    ? null
    : createItem || bulkActive
      ? (item: Option, text: string, toString?: (item: Option) => string) =>
          isCreateItem(item) ||
          isBulkItem(item) ||
          contains(toString ? toString(item) : item.label, text)
      : undefined;
  return (
    <MultiSelectSearchProvider value={searchValue}>
      <VisibleOptionsProvider value={visible}>
        <Combobox
          multiple
          items={items}
          virtualized={state.virtualized}
          onItemHighlighted={(_item, { reason, index }) => {
            // Keep the highlighted row rendered and in view in a windowed list. Pointer
            // highlights are already in view.
            if (state.virtualized && reason !== 'pointer' && index >= 0)
              state.scrollToVirtualIndex(index);
          }}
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
            else {
              if (nextOpen) disarmStaleClear();
              setOpen(nextOpen);
            }
          }}
          onOpenChangeComplete={() => {
            // The primitive's own clear follows this callback synchronously, so end the guard after it.
            queueMicrotask(disarmStaleClear);
          }}
          onInputValueChange={(next, eventDetails) => {
            if (eventDetails.isItemPress) {
              eventDetails.cancel();
              return;
            }
            if (isStaleClear(next, eventDetails.reason)) return;
            onSearchChange(next);
          }}
          value={selected}
          disabled={state.disabled}
          isItemEqualToValue={(a: Option, b: Option) => a.value === b.value}
          itemToStringLabel={(item: Option) => item.label}
          onValueChange={(items: Option[], eventDetails) => {
            if (eventDetails.reason === 'escape-key') return;
            const bulk = items.map(bulkItemTarget).find((target) => target !== null);
            if (bulk) {
              // A bulk row is an action: never select it, keep the list open and the search text.
              eventDetails.cancel();
              selectionCommitted.current = false;
              runBulk(bulk.kind === 'group' ? bulk.group : undefined);
              return;
            }
            if (items.some(isCreateItem)) {
              // Never select the Create item: cancel Base UI's own selection, close and clearing, and
              // let the confirmed result decide.
              eventDetails.cancel();
              selectionCommitted.current = false;
              createFromList((cleared) => {
                selectionCommitted.current = true;
                if (presentation === 'chips' && cleared) {
                  armStaleClear();
                  setOpen(false);
                }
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
                ) {
                  armStaleClear();
                  setOpen(false);
                }
              });
            } else state.setValue(next);
          }}
        >
          {children}
        </Combobox>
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
  children?: (option: Option) => ReactNode;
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

export function MultiSelectInput(props: ComponentProps<'input'>) {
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
      onInput={(event) => {
        props.onInput?.(event);
        tags?.onInput(event);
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

export function MultiSelectTrigger(props: ComponentProps<'button'>) {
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
export function MultiSelectValue({ children }: { children?: (option: Option) => ReactNode }) {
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
export function MultiSelectContent({ children, ...props }: ComponentProps<'div'>) {
  const presentation = useContext(PresentationContext);
  return (
    <ComboboxContent {...props} data-slot="multi-select-content">
      {presentation === 'chips' && <MultiSelectLoadingRow />}
      {children}
    </ComboboxContent>
  );
}
export function MultiSelectSearch(props: ComponentProps<'input'>) {
  const { labels } = useMultiSelect();
  return (
    <>
      <ComboboxInput
        showTrigger={false}
        placeholder={labels.searchPlaceholder}
        {...props}
        data-slot="multi-select-search"
      />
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

// One row renderer for the plain and the virtual list: a real option, or an action row.
function renderRow(
  item: Option,
  { children, createItem, selectAllItem, groupToggleItem }: RowRenderers
) {
  return isBulkItem(item)
    ? bulkItemTarget(item)?.kind === 'group'
      ? (groupToggleItem?.(item) ?? <MultiSelectGroupToggle key={item.value} item={item} />)
      : (selectAllItem?.(item) ?? <MultiSelectSelectAll key={item.value} item={item} />)
    : isCreateItem(item)
      ? (createItem?.(item) ?? <MultiSelectCreate key="multi-select-create" item={item} />)
      : children(item);
}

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
  const { options, labels, registerBulkParts } = useMultiSelect();
  useEffect(() => {
    return registerBulkParts({ selectAll: hasSelectAll, groupSelect: hasGroupToggle });
  }, [registerBulkParts, hasSelectAll, hasGroupToggle]);
  const grouped = options.some((item) => item.group !== undefined);
  const renderItem = (item: Option) =>
    renderRow(item, { children, createItem, selectAllItem, groupToggleItem });
  return (
    <ComboboxList data-slot="multi-select-list">
      {grouped
        ? (group: OptionGroup) => (
            <ComboboxGroup
              key={
                group.actions
                  ? group.actions === 'bulk'
                    ? BULK_GROUP_KEY
                    : ACTIONS_GROUP_KEY
                  : group.value
              }
              items={group.items}
              data-slot="multi-select-group"
            >
              {group.actions ? (
                <ComboboxLabel data-slot="multi-select-label" className="sr-only">
                  {group.actions === 'bulk' ? labels.bulkActions : labels.actions}
                </ComboboxLabel>
              ) : (
                group.value && (
                  // The toggle row is the visible header, so the label only names the group.
                  <ComboboxLabel
                    data-slot="multi-select-label"
                    className={group.items.some(isBulkItem) ? 'sr-only' : undefined}
                  >
                    {group.value}
                  </ComboboxLabel>
                )
              )}
              <ComboboxCollection>{renderItem}</ComboboxCollection>
            </ComboboxGroup>
          )
        : renderItem}
    </ComboboxList>
  );
}
const VIRTUAL_OVERSCAN = 6;
// Ask for the next page when the rendered range gets this close to the end of the loaded options.
const LOAD_MORE_THRESHOLD = 10;
const rowKey = (item: Option) => `${typeof item.value}:${item.value}`;

export interface MultiSelectVirtualListProps extends Omit<RowRenderers, 'groupToggleItem'> {
  /** Fixed height of every row, in px. @default 32 */
  itemSize?: number;
  /** Largest height of the list, in px. @default 252 */
  maxHeight?: number;
  /** Total number of options on the server, when known. It sets `aria-setsize`. */
  total?: number;
  /** More pages can be loaded. */
  hasMore?: boolean;
  /** A page is loading. Shows a loading row and announces it. */
  loadingMore?: BooleanProp;
  /** The last page failed to load. Shows the error with a Retry button. */
  loadError?: BooleanProp;
  /** Called once per loaded page when the end of the list is near, and by Retry. */
  onLoadMore?: () => void;
  /** Adds a Select all / Deselect all row on top of the list. */
  hasSelectAll?: boolean;
}

/**
 * The list for very large or paged options: only the rows in view are rendered, with a fixed row
 * height (`itemSize`), and the next page is requested near the end. It replaces `MultiSelectList`
 * and renders flat options (a `group` is ignored). Select all acts on every loaded option, rendered
 * or not.
 */
export function MultiSelectVirtualList({
  children,
  createItem,
  selectAllItem,
  hasSelectAll = false,
  ...props
}: MultiSelectVirtualListProps) {
  const { registerBulkParts, registerVirtual, virtualized } = useMultiSelect();
  useEffect(() => {
    return registerBulkParts({ selectAll: hasSelectAll, groupSelect: false });
  }, [registerBulkParts, hasSelectAll]);
  // The root must know before the first row mounts, so nothing renders until it flipped.
  useLayoutEffect(() => registerVirtual(), [registerVirtual]);
  return virtualized ? (
    <VirtualListBody {...props} renderers={{ children, createItem, selectAllItem }} />
  ) : null;
}

function VirtualListBody({
  renderers,
  itemSize = 32,
  maxHeight = 252,
  total,
  hasMore = false,
  loadingMore = false,
  loadError = false,
  onLoadMore,
}: Omit<
  MultiSelectVirtualListProps,
  'children' | 'createItem' | 'selectAllItem' | 'hasSelectAll'
> & {
  renderers: RowRenderers;
}) {
  const { options, setVirtualScroller } = useMultiSelect();
  const { query } = useMultiSelectSearch();
  const filtered = ComboboxPrimitive.useFilteredItems<Option | OptionGroup>();
  const items = useMemo(
    () => filtered.flatMap((entry) => ('items' in entry ? entry.items : [entry])),
    [filtered]
  );
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const count = items.length;
  const contentHeight = count * itemSize;
  const viewport = Math.min(maxHeight, contentHeight);
  const first = Math.max(0, Math.floor(scrollTop / itemSize) - VIRTUAL_OVERSCAN);
  const last = Math.min(count, Math.ceil((scrollTop + viewport) / itemSize) + VIRTUAL_OVERSCAN);
  const loaded = items.filter((item) => !isBulkItem(item) && !isCreateItem(item)).length;
  // Known total, plus the action rows. -1 means unknown, per ARIA, while more pages exist.
  const setSize = total !== undefined ? total + (count - loaded) : hasMore ? -1 : count;
  const paging = useMultiSelectPaging({
    count: options.length,
    first: options[0]?.value,
    hasMore,
    loadingMore,
    loadError,
    onLoadMore,
  });
  const { request } = paging;
  useEffect(() => {
    if (last >= count - LOAD_MORE_THRESHOLD) request();
  });
  // A new search starts at the top.
  useEffect(() => {
    // The scroll event that follows updates the window.
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [query]);
  const scrollToIndex = useStableScroll((index: number) => {
    const element = scroller.current;
    if (!element) return;
    const top = index * itemSize;
    const bottom = top + itemSize;
    if (top < element.scrollTop) element.scrollTop = top;
    else if (bottom > element.scrollTop + viewport) element.scrollTop = bottom - viewport;
  });
  useEffect(() => {
    setVirtualScroller(scrollToIndex);
    return () => setVirtualScroller(null);
  }, [scrollToIndex, setVirtualScroller]);
  return (
    <>
      <ComboboxList
        data-slot="multi-select-list"
        className="max-h-none overflow-y-visible p-0 data-empty:p-0"
      >
        {count > 0 && (
          <div
            ref={scroller}
            role="presentation"
            data-slot="multi-select-virtual-scroller"
            className="no-scrollbar h-(--viewport) overflow-y-auto overscroll-contain px-1"
            style={{ '--viewport': `${viewport}px` } as CSSProperties}
            onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          >
            <VirtualRows
              height={contentHeight}
              rows={items.slice(first, last)}
              first={first}
              itemSize={itemSize}
              setSize={setSize}
              renderers={renderers}
            />
          </div>
        )}
      </ComboboxList>
      <MultiSelectLoadMoreStatus
        count={options.length}
        loadingMore={loadingMore}
        loadError={loadError}
        onRetry={paging.retry}
        renderRetry={renderRetryButton}
      />
    </>
  );
}

function renderRetryButton(label: string, onRetry: () => void) {
  return (
    <Button type="button" variant="ghost" size="xs" onClick={onRetry}>
      {label}
    </Button>
  );
}

// The rows in the window, absolutely positioned inside a spacer as tall as the whole list.
function VirtualRows({
  height,
  rows,
  first,
  itemSize,
  setSize,
  renderers,
}: {
  height: number;
  rows: readonly Option[];
  first: number;
  itemSize: number;
  setSize: number;
  renderers: RowRenderers;
}) {
  return (
    <div
      role="presentation"
      className="relative h-(--content) w-full"
      style={{ '--content': `${height}px` } as CSSProperties}
    >
      {rows.map((item, offset) => {
        const index = first + offset;
        return (
          <VirtualRowProvider
            key={rowKey(item)}
            value={{ index, top: index * itemSize, size: itemSize, setSize }}
          >
            {renderRow(item, renderers)}
          </VirtualRowProvider>
        );
      })}
    </div>
  );
}

// A callback with a stable identity that always runs the latest closure.
function useStableScroll(callback: (index: number) => void) {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });
  return useCallback((index: number) => latest.current(index), []);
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
  const { creating } = useMultiSelect();
  const virtualRow = useVirtualRow();
  const state = {
    query: createItemQuery(item) ?? item.label,
    label: item.label,
    pending: creating,
  };
  return (
    <ComboboxItem
      {...virtualRow}
      data-slot="multi-select-create"
      value={item}
      disabled={creating}
      aria-disabled={creating || undefined}
    >
      {(typeof children === 'function' ? children(state) : children) ?? (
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
export interface MultiSelectBulkRowProps {
  item: Option;
  /** Replace the row content. A function receives the tri-state and the action text. */
  children?: ReactNode | ((state: MultiSelectBulkState) => ReactNode);
}

function BulkRow({ item, children }: MultiSelectBulkRowProps) {
  const { bulk, disabled } = useBulkRow(item);
  const virtualRow = useVirtualRow();
  return (
    <ComboboxItem
      {...virtualRow}
      data-slot={bulk.kind === 'all' ? 'multi-select-select-all' : 'multi-select-group-toggle'}
      data-state={bulk.state}
      value={item}
      disabled={disabled}
    >
      {(typeof children === 'function' ? children(bulk) : children) ?? (
        <MultiSelectBulkContent bulk={bulk} />
      )}
    </ComboboxItem>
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
  const { value, maxSelected } = useMultiSelect();
  const virtualRow = useVirtualRow();
  return (
    <ComboboxItem
      {...virtualRow}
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
  const { labels, loading, freeTags, creatable } = useMultiSelect();
  // While loading, the loading row says it. With free tags a typed text is a tag, not a miss.
  if (loading || (freeTags && !creatable)) return null;
  return <ComboboxEmpty data-slot="multi-select-empty">{labels.empty}</ComboboxEmpty>;
}
export function MultiSelectGroup(props: ComponentProps<'div'> & { items?: readonly Option[] }) {
  return <ComboboxGroup {...props} data-slot="multi-select-group" />;
}
export function MultiSelectLabel(props: ComponentProps<'div'>) {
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
  children?: (option: Option) => ReactNode;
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
