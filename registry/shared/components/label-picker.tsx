'use client';

import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import {
  type LabelSwatch as BaseSwatch,
  swatchClass,
} from '@/registry/shared/components/label-badge';
import {
  useMultiSelect,
  type MultiSelectBaseProps,
  type MultiSelectLabels,
  type MultiSelectOption,
} from '@/registry/shared/components/multi-select';
import { normalizeHex } from '@/registry/shared/lib/label-color';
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
import { useMultiSelectSearch } from '@/registry/shared/lib/multi-select-search';

/** The strings of the Create dialog and the color picker. */
export interface LabelPickerCreateLabels {
  /** The text of `LabelPickerCreateTrigger`. */
  createTrigger: string;
  createTitle: string;
  createDescription: string;
  nameLabel: string;
  /** The name of the color radio group, and the label above the swatches. */
  colorLabel: string;
  /** The accessible name of a swatch. Receives the palette entry, defaults to its `name`. */
  colorName: (entry: PaletteEntry) => string;
  /** The label of the hex field in `LabelColorCustom`. */
  customColorLabel: string;
  customColorHint: string;
  /** The placeholder of the hex field. */
  customColorPlaceholder: string;
  invalidHex: string;
  createCancel: string;
  createSubmit: string;
  /** Announced and shown while `onCreate` runs. */
  createPending: string;
  nameRequired: string;
  nameTaken: (name: string) => string;
  /** Shown inside the dialog when `onCreate` rejects. */
  createError: (name: string) => string;
}

/** The strings of the picker. The multi-select strings are the base, label-picker adds its own. */
export type LabelPickerLabels = MultiSelectLabels & LabelPickerCreateLabels;

const defaultCreateLabels: LabelPickerCreateLabels = {
  createTrigger: 'New label',
  createTitle: 'Create label',
  createDescription: 'Give the label a name and a color.',
  nameLabel: 'Name',
  colorLabel: 'Color',
  colorName: (entry) => entry.name,
  customColorLabel: 'Custom color',
  customColorHint: 'Three or six hex digits, for example 3b82f6',
  customColorPlaceholder: 'for example 3b82f6',
  invalidHex: 'Enter three or six hex digits, for example 3b82f6',
  createCancel: 'Cancel',
  createSubmit: 'Create',
  createPending: 'Creating label',
  nameRequired: 'Enter a name for the label',
  nameTaken: (name) => `A label named "${name}" already exists`,
  createError: (name) => `Could not create label "${name}". Try again.`,
};

/** How a create from the dialog ended. */
type CreateOutcome = 'created' | 'cancelled' | 'failed';

interface CreateDraftRequest {
  draft: LabelDraft;
  resolve: (outcome: CreateOutcome) => void;
}

/** The Create dialog state. The Create row, `LabelPickerCreateTrigger` and `useLabelPicker` open it. */
export interface LabelPickerCreateDialogState {
  open: boolean;
  /** The name the dialog starts with: the search text when it was opened from the Create row. */
  name: string;
  /** Opens the dialog. Does nothing while no `LabelPickerCreateDialog` is mounted. */
  openDialog: (name?: string) => void;
  closeDialog: () => void;
  /** The element that had focus when the dialog opened, while it is still in the document. */
  getOpener: () => HTMLElement | null;
}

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
  strings: LabelPickerCreateLabels;
  createDialog: LabelPickerCreateDialogState;
  /** Internal: a mounted `LabelPickerCreateDialog` claims the Create row. Returns the release. */
  registerCreateDialog: (
    onOpenChange: RefObject<((open: boolean) => void) | undefined>
  ) => () => void;
  /** Internal: the draft the dialog hands to `onCreate`, see `useCreateDialogFlow`. */
  draftRequest: RefObject<CreateDraftRequest | null>;
  hasCreate: boolean;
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
  const [dialog, setDialog] = useState({ open: false, name: '' });
  const dialogClaims = useRef(new Set<RefObject<((open: boolean) => void) | undefined>>());
  const dialogOpen = useRef(false);
  const dialogOpener = useRef<HTMLElement | null>(null);
  const draftRequest = useRef<CreateDraftRequest | null>(null);
  const registerCreateDialog = useCallback(
    (onOpenChange: RefObject<((open: boolean) => void) | undefined>) => {
      dialogClaims.current.add(onOpenChange);
      return () => {
        dialogClaims.current.delete(onOpenChange);
      };
    },
    []
  );
  const changeDialog = useCallback((open: boolean, name?: string) => {
    setDialog((current) => ({ open, name: name ?? current.name }));
    if (dialogOpen.current === open) return;
    dialogOpen.current = open;
    // Remember where focus was, so the dialog can give it back whichever way it was opened.
    if (open) {
      const active = document.activeElement;
      dialogOpener.current =
        active instanceof HTMLElement && active !== document.body ? active : null;
    }
    for (const claim of dialogClaims.current) claim.current?.(open);
  }, []);
  const createDialog = useMemo<LabelPickerCreateDialogState>(
    () => ({
      open: dialog.open,
      name: dialog.name,
      openDialog: (name = '') => {
        if (dialogClaims.current.size > 0) changeDialog(true, name);
      },
      closeDialog: () => changeDialog(false),
      getOpener: () => (dialogOpener.current?.isConnected ? dialogOpener.current : null),
    }),
    [dialog, changeDialog]
  );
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
  const mergedLabels = useMemo(
    () => ({ ...defaultLabels, ...defaultCreateLabels, ...labels }),
    [labels]
  );
  const hasCreate = onCreate !== undefined;
  const context = useMemo<LabelPickerContextValue>(
    () => ({
      options,
      byId,
      optionById,
      palette,
      nextColor,
      resolveColor,
      manage,
      strings: mergedLabels,
      createDialog,
      registerCreateDialog,
      draftRequest,
      hasCreate,
    }),
    [
      options,
      byId,
      optionById,
      palette,
      nextColor,
      resolveColor,
      manage,
      mergedLabels,
      createDialog,
      registerCreateDialog,
      hasCreate,
    ]
  );
  const handleCreate = onCreate
    ? (query: string) => {
        const toCreated = (label: CreatedLabel<Id>) => (label ? toOption(label) : null);
        const request = draftRequest.current;
        if (request) {
          // The Create dialog asked: it needs to know how this create ended.
          draftRequest.current = null;
          const settle = (label: CreatedLabel<Id>) => {
            request.resolve(label ? 'created' : 'cancelled');
            return toCreated(label);
          };
          const fail = (error: unknown) => {
            request.resolve('failed');
            throw error;
          };
          try {
            const created = onCreate(request.draft);
            return isPromise(created) ? created.then(settle, fail) : settle(created);
          } catch (error) {
            return fail(error);
          }
        }
        if (dialogClaims.current.size > 0) {
          // A Create dialog is mounted: the Create row opens it instead of creating right away.
          changeDialog(true, query);
          return null;
        }
        const created = onCreate({ name: query, color: nextColor });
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
  const { options, byId, palette, resolveColor, manage, createDialog } = useLabelPickerContext();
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
    /** Open the Create dialog from your own button. It needs `onCreate` and a mounted `LabelPickerCreateDialog`. */
    createDialog,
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
 * A swatch that follows the palette of the root it is in. Outside a root it uses the default. A
 * palette color is a static class; a hex color is applied from JavaScript after hydration, so
 * nothing here needs an inline style.
 */
export function LabelSwatch({
  color,
  className,
  ref,
  ...props
}: Omit<ComponentProps<typeof BaseSwatch>, 'palette'>) {
  const palette = useContext(LabelPickerContext)?.palette;
  const { color: value, className: fill } = resolveLabelColor(color, palette);
  const cssValue = fill ? undefined : value;
  const element = useRef<HTMLSpanElement | null>(null);
  // Stable while the consumer ref is: the consumer is attached once per mount, whatever the color.
  const release = useRef<unknown>(undefined);
  const composedRef = useCallback(
    (node: HTMLSpanElement | null) => {
      element.current = node;
      if (node) {
        if (typeof ref === 'function') release.current = ref(node);
        else if (ref) ref.current = node;
        return;
      }
      if (typeof release.current === 'function') release.current();
      else if (typeof ref === 'function') ref(null);
      else if (ref) ref.current = null;
      release.current = undefined;
    },
    [ref]
  );
  // The color is kept in step by an effect, so a new color never re-attaches the consumer ref.
  useLayoutEffect(() => {
    const node = element.current;
    if (!node || cssValue === undefined) return undefined;
    node.style.setProperty('--label-color', cssValue);
    return () => {
      node.style.removeProperty('--label-color');
      if (!node.getAttribute('style')) node.removeAttribute('style');
    };
  }, [cssValue]);
  return (
    <span
      {...props}
      ref={composedRef}
      role="presentation"
      aria-hidden="true"
      data-slot="label-picker-swatch"
      className={cn(swatchClass, fill ?? 'bg-(--label-color)', className)}
    />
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

/** The strings of the Create dialog and the color picker, with the root's overrides applied. */
export function useLabelPickerStrings() {
  return useContext(LabelPickerContext)?.strings ?? { ...defaultCreateLabels };
}

// ---- Color picker state ----

export interface LabelColorState {
  /** The strings of the picker: the root's, with the `labels` of `LabelColorPicker` on top. */
  strings: LabelPickerCreateLabels;
  /** The palette to offer: the `palette` of `LabelColorPicker`, else the root's, else the default. */
  palette: readonly PaletteEntry[];
  color: LabelColor;
  setColor: (color: LabelColor) => void;
  /** What was typed in `LabelColorCustom`. Empty while a palette swatch is the color. */
  customText: string;
  setCustomText: (text: string) => void;
  /** True while the custom text is not a valid hex color. */
  customInvalid: boolean;
  /** The value of the radio group: the token of the checked swatch, or '' when none is. */
  radioValue: string;
  /** Picks a palette swatch. It clears the custom text. */
  pickToken: (token: string) => void;
  /** Activating the swatch that is already checked: its radio reports no change, so this drops the draft. */
  reselectToken: (token: string) => void;
  /** Types in the custom field. A valid hex becomes the color. */
  typeCustom: (text: string) => void;
  /** True once the custom field lost focus or a create was tried: only then is an error shown. */
  customTouched: boolean;
  touchCustom: () => void;
}

const LabelColorStateContext = createContext<LabelColorState | null>(null);

/** Internal: the Create dialog shares its color state with the picker inside it. */
export function LabelColorStateProvider({
  value,
  children,
}: {
  value: LabelColorState;
  children: ReactNode;
}) {
  return (
    <LabelColorStateContext.Provider value={value}>{children}</LabelColorStateContext.Provider>
  );
}

/**
 * What was typed in the hex field, apart from the committed color: a parent can decline an edit,
 * and the field must not make the checked swatch disagree with `value`. `draft` is `null` while the
 * field shows the color itself; an external color change that the draft does not describe drops it.
 */
function useHexDraft(color: LabelColor) {
  const [draft, setDraft] = useState<string | null>(null);
  const colorKey = 'token' in color ? `t:${color.token}` : `h:${color.hex}`;
  const [seenKey, setSeenKey] = useState(colorKey);
  if (seenKey !== colorKey) {
    setSeenKey(colorKey);
    // Two invalid texts are not the same thing: only a valid hex can describe the new color.
    const typed = draft === null ? null : normalizeHex(draft);
    const describes = typed !== null && 'hex' in color && typed === normalizeHex(color.hex);
    if (draft !== null && !describes) setDraft(null);
  }
  return { draft, setDraft, customText: draft ?? ('hex' in color ? color.hex : '') };
}

/** Controlled or uncontrolled color state, and what the swatches and the custom field need of it. */
export function useLabelColorState({
  value,
  defaultValue,
  onValueChange,
  labels,
  palette: ownPalette,
}: {
  value?: LabelColor;
  defaultValue?: LabelColor;
  onValueChange?: (color: LabelColor) => void;
  labels?: Partial<LabelPickerCreateLabels>;
  palette?: readonly PaletteEntry[];
}): LabelColorState {
  const root = useContext(LabelPickerContext);
  const palette = ownPalette ?? root?.palette ?? defaultLabelPalette;
  const strings = useMemo(
    () => ({ ...(root?.strings ?? defaultCreateLabels), ...labels }),
    [root?.strings, labels]
  );
  const emptyPaletteColor = nextLabelColor([], palette);
  const fallback = root?.nextColor ?? emptyPaletteColor;
  const [inner, setInner] = useState<LabelColor>(defaultValue ?? fallback);
  // The swatch to go back to when the custom field is cleared.
  const initialColor = value ?? defaultValue ?? fallback;
  const [lastToken, setLastToken] = useState(
    'token' in initialColor
      ? initialColor.token
      : 'token' in emptyPaletteColor
        ? emptyPaletteColor.token
        : 'chart-1'
  );
  const color = value ?? inner;
  // A swatch chosen from outside (a controlled `value`) is where clearing the hex goes back to.
  if ('token' in color && color.token !== lastToken) setLastToken(color.token);
  const { setDraft, customText } = useHexDraft(color);
  const setCustomText = setDraft;
  const setColor = useCallback(
    (next: LabelColor) => {
      setInner(next);
      onValueChange?.(next);
    },
    [onValueChange]
  );
  const [customTouched, setCustomTouched] = useState(false);
  const customInvalid = customText.trim() !== '' && normalizeHex(customText) === null;
  return {
    strings,
    palette,
    color,
    setColor,
    customText,
    setCustomText,
    customInvalid,
    radioValue: 'token' in color ? color.token : '',
    customTouched,
    touchCustom: () => setCustomTouched(true),
    pickToken: (token) => {
      setDraft(null);
      setCustomTouched(false);
      setLastToken(token);
      setColor({ token });
    },
    reselectToken: (token) => {
      if (token !== (('token' in color && color.token) || '')) return;
      setDraft(null);
      setCustomTouched(false);
    },
    typeCustom: (text) => {
      setDraft(text);
      const hex = normalizeHex(text);
      if (hex) setColor({ hex });
      // An empty field leaves no hidden hex behind: the last swatch is the color again.
      else if (text.trim() === '' && 'hex' in color) setColor({ token: lastToken });
    },
  };
}

/** The color state of the `LabelColorPicker` this part is in. */
export function useLabelColorStateContext() {
  const state = useContext(LabelColorStateContext);
  if (!state) throw new Error('LabelColorCustom must be inside LabelColorPicker');
  return state;
}

/** The state of the closest Create dialog, or of its own props. Used by `LabelColorPicker`. */
export function useLabelColorPickerState(props: {
  value?: LabelColor;
  defaultValue?: LabelColor;
  onValueChange?: (color: LabelColor) => void;
  labels?: Partial<LabelPickerCreateLabels>;
  palette?: readonly PaletteEntry[];
}) {
  const own = useLabelColorState(props);
  return useContext(LabelColorStateContext) ?? own;
}

/** The swatches to offer: the palette entries with their accessible names. */
export function useColorOptions({ palette, strings }: LabelColorState) {
  const { colorName } = strings;
  return useMemo(
    () => palette.map((entry) => ({ entry, name: colorName(entry) })),
    [palette, colorName]
  );
}

// ---- Create dialog ----

export interface CreateDialogRoot {
  open: boolean;
  name: string;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  getOpener: () => HTMLElement | null;
}

/** The state of `LabelPickerCreateDialog`: claims the Create row and keeps the dialog open while pending. */
export function useCreateDialogRoot(
  onOpenChange?: (open: boolean) => void,
  // False for a copy that is not in the document (React Aria's hidden collection render).
  isActive = true
): CreateDialogRoot {
  const { createDialog, registerCreateDialog } = useLabelPickerContext();
  const { creating } = useMultiSelect();
  const handler = useRef(onOpenChange);
  useEffect(() => {
    handler.current = onOpenChange;
  });
  useEffect(
    () => (isActive ? registerCreateDialog(handler) : undefined),
    [registerCreateDialog, isActive]
  );
  const { open, name, closeDialog, openDialog } = createDialog;
  return {
    open,
    name,
    pending: creating,
    getOpener: createDialog.getOpener,
    // A create cannot be taken back: the dialog stays until it settles.
    onOpenChange: (next) => {
      if (next) openDialog(name);
      else if (!creating) closeDialog();
    },
  };
}

export type CreateFormError =
  | { field: 'name'; message: string }
  | { field: 'color'; message: string }
  | { field: 'form'; message: string };

export type CreateFormState = ReturnType<typeof useCreateForm>;

/** The form of the Create dialog: validation, the async create and its outcome. */
export function useCreateForm(initialName: string) {
  const { createDialog, options, nextColor, strings, draftRequest, hasCreate } =
    useLabelPickerContext();
  const { creating, disabled, requestCreate } = useMultiSelect();
  const { onSearchChange } = useMultiSelectSearch();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<CreateFormError | null>(null);
  const colorState = useLabelColorState({ defaultValue: nextColor });
  const nameId = useId();
  const errorId = useId();
  // The fields are found by id when a create is refused: a ref would make the whole form object a ref.
  const focusName = () => document.getElementById(nameId)?.focus();
  const focusCustom = () =>
    document
      .getElementById(nameId)
      ?.closest('form')
      ?.querySelector<HTMLInputElement>('[data-slot="label-picker-color-custom-input"]')
      ?.focus();

  const submit = (event?: FormEvent) => {
    // The dialog is portaled, but React still bubbles its events to the form that wraps the picker.
    event?.preventDefault();
    event?.stopPropagation();
    if (creating) return;
    const trimmed = name.trim();
    if (trimmed === '') {
      setError({ field: 'name', message: strings.nameRequired });
      focusName();
      return;
    }
    const lower = trimmed.toLowerCase();
    if (options.some((label) => label.name.trim().toLowerCase() === lower)) {
      setError({ field: 'name', message: strings.nameTaken(trimmed) });
      focusName();
      return;
    }
    if (colorState.customInvalid) {
      colorState.touchCustom();
      setError({ field: 'color', message: strings.invalidHex });
      focusCustom();
      return;
    }
    setError(null);
    if (!hasCreate || disabled) {
      setError({ field: 'form', message: strings.createError(trimmed) });
      return;
    }
    void new Promise<CreateOutcome>((resolve) => {
      draftRequest.current = { draft: { name: trimmed, color: colorState.color }, resolve };
      // The typed search text goes once the label is selected.
      requestCreate(trimmed, () => onSearchChange(''));
    }).then((outcome) => {
      if (outcome === 'failed') {
        setError({ field: 'form', message: strings.createError(trimmed) });
      } else createDialog.closeDialog();
    });
  };

  return {
    nameId,
    errorId,
    name,
    setName: (next: string) => {
      setName(next);
      if (error?.field === 'name') setError(null);
    },
    error,
    clearColorError: () => {
      if (error?.field === 'color') setError(null);
    },
    colorState,
    pending: creating,
    submit,
    cancel: () => createDialog.closeDialog(),
  };
}

/** An error under a field. It is announced when it appears and the field points at it. */
export function CreateFieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {children}
    </p>
  );
}

/** The form level error of the Create dialog and the polite status of a pending create. */
export function CreateFormFeedback({
  error,
  isPending,
}: {
  error: CreateFormError | null;
  isPending: boolean;
}) {
  const strings = useLabelPickerStrings();
  return (
    <>
      {error?.field === 'form' && (
        <p role="alert" data-slot="label-picker-create-error" className="text-sm text-destructive">
          {error.message}
        </p>
      )}
      <span role="status" className="sr-only">
        {isPending ? strings.createPending : ''}
      </span>
    </>
  );
}

/**
 * The form of the Create dialog. Each base passes its own parts (they use that base's primitives);
 * the form state, the layout and the feedback are shared.
 */
export function CreateFormShell({
  name,
  Header,
  NameField,
  Colors,
  Footer,
}: {
  name: string;
  Header: ComponentType;
  NameField: ComponentType<{ form: CreateFormState }>;
  Colors: ComponentType;
  Footer: ComponentType<{ form: CreateFormState }>;
}) {
  const form = useCreateForm(name);
  return (
    <LabelColorStateProvider value={form.colorState}>
      <form
        onSubmit={form.submit}
        noValidate
        data-slot="label-picker-create-dialog"
        className="contents"
      >
        <Header />
        <NameField form={form} />
        <Colors />
        <CreateFormFeedback error={form.error} isPending={form.pending} />
        <Footer form={form} />
      </form>
    </LabelColorStateProvider>
  );
}
