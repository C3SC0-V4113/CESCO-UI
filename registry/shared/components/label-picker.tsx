'use client';

import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react';

import {
  useMultiSelect,
  type MultiSelectBaseProps,
  type MultiSelectLabels,
  type MultiSelectOption,
} from '@/registry/shared/components/multi-select';
import {
  defaultLabelPalette,
  nextLabelColor,
  resolveLabelColor,
  type Label,
  type LabelColor,
  type LabelDraft,
  type LabelId,
  type PaletteEntry,
  type ResolvedLabelColor,
} from '@/registry/shared/lib/label-palette';

/** The strings of the picker. The multi-select strings are the base, label-picker only overrides some. */
export type LabelPickerLabels = MultiSelectLabels;

/** Where the Manage parts will keep their state (a later release). It is part of the context now. */
export interface LabelPickerManage {
  open: boolean;
  setOpen: (open: boolean) => void;
  editingId: LabelId | null;
  startEdit: (id: LabelId) => void;
  stopEdit: () => void;
}

interface LabelPickerContextValue {
  options: readonly Label<LabelId>[];
  byId: ReadonlyMap<LabelId, Label<LabelId>>;
  /** The multi-select option of each label. Items need the same object the collection holds. */
  optionById: ReadonlyMap<LabelId, MultiSelectOption<LabelId>>;
  palette: readonly PaletteEntry[];
  /** The color the Create row and `onCreate` assign next. */
  nextColor: LabelColor;
  resolveColor: (label: Pick<Label<LabelId>, 'color'>) => ResolvedLabelColor;
  manage: LabelPickerManage;
}

const LabelPickerContext = createContext<LabelPickerContextValue | null>(null);

/** Internal: shares the state of `useLabelPickerRoot` with the parts. Each base renders it once. */
export function LabelPickerProvider({
  value,
  children,
}: {
  value: LabelPickerContextValue;
  children: ReactNode;
}) {
  return <LabelPickerContext.Provider value={value}>{children}</LabelPickerContext.Provider>;
}

function useLabelPickerContext() {
  const context = useContext(LabelPickerContext);
  if (!context) throw new Error('Label picker parts must be inside LabelPickerRoot');
  return context;
}

/** What `onCreate` may return: the created label, or nothing to cancel silently. */
type CreatedLabel<Id extends LabelId> = Label<Id> | null | undefined | void;

export type LabelPickerRootProps<Id extends LabelId = string> = Pick<
  MultiSelectBaseProps<Id>,
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'name'
  | 'disabled'
  | 'invalid'
  | 'maxSelected'
  | 'inputValue'
  | 'onInputValueChange'
  | 'loading'
  | 'filter'
  | 'children'
> & {
  /** Your labels. The picker never stores them: create, rename and delete by changing this array. */
  options: readonly Label<Id>[];
  /** The UI strings. Pass only the ones you change. */
  labels?: Partial<LabelPickerLabels>;
  /** The colors offered for new labels. Defaults to the theme tokens `chart-1` to `chart-5`, `primary` and `destructive`. */
  palette?: readonly PaletteEntry[];
  /** `chips` shows the selection inline with the search input, `trigger` shows a summary button. */
  presentation?: 'chips' | 'trigger';
  /**
   * Offers a Create row when the search text matches no label. The draft has the typed name and the
   * next palette color. Return the created label (with the id you assigned) or a Promise of it.
   * Returning nothing cancels silently, a rejection is a failure.
   */
  onCreate?: (draft: LabelDraft) => CreatedLabel<Id> | Promise<CreatedLabel<Id>>;
};

const defaultLabels: Partial<MultiSelectLabels> = {
  placeholder: 'Select labels',
  searchPlaceholder: 'Search labels',
  empty: 'No labels found',
  clear: 'Clear labels',
  loading: 'Loading labels',
  create: (query) => `Create label "${query}"`,
  createFailed: (query) => `Could not create label "${query}"`,
  createDiscarded: (label) => `Label ${label} was created but not added`,
};

function toOption<Id extends LabelId>(label: Label<Id>): MultiSelectOption<Id> {
  return { value: label.id, label: label.name, disabled: label.disabled };
}

function isPromise<T>(value: T | Promise<T>): value is Promise<T> {
  return typeof value === 'object' && value !== null && 'then' in value;
}

/**
 * The state behind `LabelPickerRoot`. Each base renders `LabelPickerProvider` with
 * `context` around its multi-select root, and spreads `multiSelect` on that root.
 */
export function useLabelPickerRoot<Id extends LabelId>({
  options,
  labels,
  palette = defaultLabelPalette,
  onCreate,
}: Pick<LabelPickerRootProps<Id>, 'options' | 'labels' | 'palette' | 'onCreate'>) {
  const [manageOpen, setManageOpen] = useState(false);
  const [editingId, setEditingId] = useState<LabelId | null>(null);
  const stopEdit = useCallback(() => setEditingId(null), []);
  const manage = useMemo<LabelPickerManage>(
    () => ({
      open: manageOpen,
      setOpen: setManageOpen,
      editingId,
      startEdit: setEditingId,
      stopEdit,
    }),
    [manageOpen, editingId, stopEdit]
  );
  const multiSelectOptions = useMemo(() => options.map(toOption), [options]);
  const byId = useMemo(
    () => new Map<LabelId, Label<LabelId>>(options.map((label) => [label.id, label])),
    [options]
  );
  const optionById = useMemo(
    () => new Map<LabelId, MultiSelectOption<LabelId>>(multiSelectOptions.map((o) => [o.value, o])),
    [multiSelectOptions]
  );
  const nextColor = useMemo(() => nextLabelColor(options, palette), [options, palette]);
  const resolveColor = useCallback(
    (label: Pick<Label<LabelId>, 'color'>) => resolveLabelColor(label.color, palette),
    [palette]
  );
  const context = useMemo<LabelPickerContextValue>(
    () => ({
      options,
      byId,
      optionById,
      palette,
      nextColor,
      resolveColor,
      manage,
    }),
    [options, byId, optionById, palette, nextColor, resolveColor, manage]
  );
  const mergedLabels = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const handleCreate = onCreate
    ? (query: string) => {
        const created = onCreate({ name: query, color: nextColor });
        const toCreated = (label: CreatedLabel<Id>) => (label ? toOption(label) : null);
        return isPromise(created) ? created.then(toCreated) : toCreated(created);
      }
    : undefined;
  return {
    context,
    multiSelect: { options: multiSelectOptions, labels: mergedLabels, onCreate: handleCreate },
  };
}

/**
 * Reads the label picker. It is read-only: you own the data and its API calls, the picker only
 * renders it. `useMultiSelect` stays available for the search and selection state.
 */
export function useLabelPicker<Id extends LabelId = string>() {
  const { options, byId, palette, resolveColor, manage } = useLabelPickerContext();
  const { value } = useMultiSelect();
  const selected = useMemo(
    () => value.flatMap((id) => byId.get(id) ?? []) as Label<Id>[],
    [value, byId]
  );
  return {
    options: options as readonly Label<Id>[],
    byId: byId as ReadonlyMap<Id, Label<Id>>,
    selected,
    palette,
    resolveColor,
    manage,
  };
}

/** The color Create offers next, for a custom Create row. */
export function useNextLabelColor() {
  return useLabelPickerContext().nextColor;
}

/** Internal: the shared state of the root, for the per-base parts. */
export function useLabelPickerInternals() {
  return useLabelPickerContext();
}

/**
 * A decorative color dot. It is hidden from assistive technology: the name next to it is the label.
 * The color reaches the dot through the `--label-color` custom property, so the class is static.
 */
export function LabelSwatch({
  color,
  className,
  ...props
}: Omit<ComponentProps<'span'>, 'color' | 'children'> & { color: LabelColor }) {
  const palette = useContext(LabelPickerContext)?.palette;
  const style = { '--label-color': resolveLabelColor(color, palette).color } as CSSProperties;
  return (
    <span
      {...props}
      role="presentation"
      aria-hidden="true"
      data-slot="label-picker-swatch"
      style={style}
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full bg-(--label-color) ring-1 ring-border ring-inset',
        className
      )}
    />
  );
}

/**
 * A read-only label: a swatch and the name. It needs no root, no context and no JavaScript, so it
 * renders on the server (for example in an Astro page without a `client:*` directive). Inside a
 * root it follows the palette of that root, outside it uses the default palette.
 */
export function LabelBadge({
  label,
  className,
  ...props
}: Omit<ComponentProps<'span'>, 'children'> & { label: Pick<Label<LabelId>, 'name' | 'color'> }) {
  return (
    <span
      {...props}
      data-slot="label-picker-badge"
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full border bg-muted px-2 py-0.5 text-xs font-medium text-foreground',
        className
      )}
    >
      <LabelSwatch color={label.color} />
      <span className="min-w-0 truncate">{label.name}</span>
    </span>
  );
}

/** The content of a chip or a selected summary: a swatch and the current name of the label. */
export function LabelChipContent({ option }: { option: MultiSelectOption<LabelId> }) {
  const label = useLabelPickerContext().byId.get(option.value);
  return (
    <span data-slot="label-picker-chip" className="flex min-w-0 items-center gap-1.5">
      {label && <LabelSwatch color={label.color} />}
      <span className="min-w-0 truncate">{label?.name ?? option.label}</span>
    </span>
  );
}

/** The content of a list row: a swatch, the name and a muted description. */
export function LabelItemContent({
  label: initial,
  children,
}: {
  label: Label<LabelId>;
  children?: ReactNode;
}) {
  // Read the label again: React Aria caches a row element per option object.
  const label = useLabelPickerContext().byId.get(initial.id) ?? initial;
  return (
    <span data-slot="label-picker-item" className="flex min-w-0 flex-1 items-center gap-2">
      <LabelSwatch color={label.color} />
      {children ?? (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{label.name}</span>
          {label.description && (
            <span className="truncate text-xs text-muted-foreground">{label.description}</span>
          )}
        </span>
      )}
    </span>
  );
}
