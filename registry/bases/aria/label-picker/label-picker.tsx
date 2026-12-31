'use client';

import { cn } from 'cn';
import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  ButtonContext,
  FieldErrorContext,
  GroupContext,
  InputContext,
  LabelContext,
  OverlayTriggerStateContext,
  PopoverContext,
  Radio,
  TextContext,
} from 'react-aria-components';

import {
  MultiSelectChipList,
  MultiSelectChips,
  MultiSelectClear,
  MultiSelectContent,
  MultiSelectCreate,
  MultiSelectEmpty,
  MultiSelectInput,
  MultiSelectItem,
  MultiSelectList,
  MultiSelectRoot,
  MultiSelectSearch,
  MultiSelectTrigger,
  MultiSelectValue,
  useMultiSelect,
  type MultiSelectRootProps,
} from '@/registry/bases/aria/multi-select/multi-select';
import { Button } from '@/registry/bases/aria/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/registry/bases/aria/ui/dialog';
import { Input } from '@/registry/bases/aria/ui/input';
import { Label as FieldLabel } from '@/registry/bases/aria/ui/label';
import { RadioGroup } from '@/registry/bases/aria/ui/radio-group';
import {
  CreateFieldError,
  CreateFormShell,
  LabelChipContent,
  LabelColorStateProvider,
  LabelItemContent,
  LabelPickerProvider,
  LabelSwatch,
  useColorOptions,
  useCreateDialogRoot,
  useLabelColorPickerState,
  useLabelColorStateContext,
  useLabelPickerInternals,
  useLabelPickerRoot,
  useLabelPickerStrings,
  useNextLabelColor,
  type CreateFormState,
  type LabelPickerCreateLabels,
  type LabelPickerRootProps,
} from '@/registry/shared/components/label-picker';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import { cssColorRef, paletteFill } from '@/registry/shared/lib/label-color';
import {
  type Label,
  type LabelColor,
  type LabelId,
  type PaletteEntry,
} from '@/registry/shared/lib/label-palette';

export { useMultiSelect } from '@/registry/bases/aria/multi-select/multi-select';
export { LabelBadge } from '@/registry/shared/components/label-badge';
export { LabelSwatch, useLabelPicker } from '@/registry/shared/components/label-picker';
export {
  defaultLabelPalette,
  labelPaletteTokens,
  nextLabelColor,
  resolveLabelColor,
} from '@/registry/shared/lib/label-palette';
export type {
  LabelPickerCreateDialogState,
  LabelPickerCreateLabels,
  LabelPickerLabels,
  LabelPickerManage,
  LabelPickerRootProps,
} from '@/registry/shared/components/label-picker';
export type {
  Label,
  LabelColor,
  LabelDraft,
  LabelId,
  PaletteEntry,
  ResolvedLabelColor,
} from '@/registry/shared/lib/label-palette';

/**
 * The root. It owns no markup: it maps your labels to multi-select options and shares them with the
 * parts. Compose the parts inside it, the parts you mount decide what the picker can do.
 */
export function LabelPickerRoot<Id extends LabelId = string>({
  options,
  labels,
  palette,
  onCreate,
  ...props
}: LabelPickerRootProps<Id>) {
  const { context, multiSelect } = useLabelPickerRoot({ options, labels, palette, onCreate });
  return (
    <LabelPickerProvider value={context}>
      <MultiSelectRoot<LabelId>
        {...({ ...props, ...multiSelect } as unknown as MultiSelectRootProps<LabelId>)}
      />
    </LabelPickerProvider>
  );
}

export function LabelPickerChips(props: ComponentProps<'div'>) {
  return <MultiSelectChips {...props} />;
}

/** The selected labels as chips: the current name of each label next to a decorative swatch. */
export function LabelPickerChipList({ max }: { max?: number }) {
  return (
    <MultiSelectChipList max={max}>
      {(option) => <LabelChipContent option={option} />}
    </MultiSelectChipList>
  );
}

export function LabelPickerInput(props: ComponentProps<'input'>) {
  return <MultiSelectInput {...props} />;
}

export function LabelPickerTrigger(props: ComponentProps<'button'>) {
  return <MultiSelectTrigger {...props} />;
}

/** The summary inside a trigger: how many labels are selected, or the placeholder. */
export function LabelPickerValue() {
  return <MultiSelectValue />;
}

export function LabelPickerContent(props: ComponentProps<'div'>) {
  return <MultiSelectContent {...props} />;
}

export function LabelPickerSearch(props: ComponentProps<'input'>) {
  return <MultiSelectSearch {...props} />;
}

export function LabelPickerEmpty() {
  return <MultiSelectEmpty />;
}

export function LabelPickerClear() {
  return <MultiSelectClear />;
}

// React Aria keys a collection row by its `id` prop (else by its index) and caches rows per option.
// The `id` is read by that collection to key the row, it is not rendered.
function CreateRow({
  item,
}: {
  id: string;
  item: Parameters<typeof MultiSelectCreate>[0]['item'];
}) {
  const color = useNextLabelColor();
  return (
    <MultiSelectCreate item={item}>
      <span data-slot="label-picker-create" className="flex min-w-0 items-center gap-2">
        <LabelSwatch color={color} />
        <span className="min-w-0 truncate">{item.label}</span>
      </span>
    </MultiSelectCreate>
  );
}

/**
 * The options of the popup. By default each row is a `LabelPickerItem`; pass a render function to
 * compose your own, and give each row a `key`. With `onCreate` on the root the list ends in a Create
 * row that shows the color the new label gets.
 */
export function LabelPickerList({
  children,
  hasSelectAll,
}: {
  children?: (label: Label<LabelId>) => ReactNode;
  /** Adds a Select all row on top of the list. */
  hasSelectAll?: boolean;
}) {
  const { byId } = useLabelPickerInternals();
  return (
    <MultiSelectList
      hasSelectAll={hasSelectAll}
      createItem={(item) => (
        <CreateRow key="label-picker-create" id="label-picker-create" item={item} />
      )}
    >
      {(option) => {
        const label = byId.get(option.value);
        const row = label ? (
          (children?.(label) ?? (
            <MultiSelectItem option={option}>
              <LabelItemContent label={label} />
            </MultiSelectItem>
          ))
        ) : (
          <MultiSelectItem option={option} />
        );
        // Local to React Aria: give every row, also custom ones, a stable key.
        return isValidElement<{ id?: string }>(row)
          ? cloneElement(row, { id: `label-picker:${typeof option.value}:${option.value}` })
          : row;
      }}
    </MultiSelectList>
  );
}

/** A list row: a decorative swatch, the name and a muted description. Pass children to replace the text. */
export function LabelPickerItem({
  label,
  children,
}: {
  label: Label<LabelId>;
  children?: ReactNode;
}) {
  const { optionById } = useLabelPickerInternals();
  const option = optionById.get(label.id);
  if (!option) return null;
  return (
    <MultiSelectItem option={option}>
      <LabelItemContent label={label}>{children}</LabelItemContent>
    </MultiSelectItem>
  );
}

// A swatch is a radio. The selected one has a solid border and a check, so it does not rely on color.
// The border of the others is `foreground/40`, which reads on grayscale chart tokens too.
// Keyboard focus is an outline, not a ring: forced colors repaint outlines and drop shadows, and an
// install has no site CSS to add one. Nothing transitions it, so it is complete on the first frame.
const optionClass =
  'group/color relative grid size-7 shrink-0 place-items-center rounded-full border border-foreground/40 outline-none transition-transform duration-150 ease-out data-hovered:border-foreground/70 data-focus-visible:border-ring data-focus-visible:outline-2 data-focus-visible:outline-solid data-focus-visible:outline-offset-2 data-focus-visible:outline-ring forced-colors:data-focus-visible:outline-transparent data-selected:border-2 data-selected:border-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 motion-safe:data-pressed:scale-[0.97] motion-reduce:transition-none';
const checkClass =
  'grid size-4 place-items-center rounded-full bg-background text-foreground opacity-0 group-data-selected/color:opacity-100 motion-safe:group-data-selected/color:animate-in motion-safe:group-data-selected/color:fade-in-0 motion-safe:group-data-selected/color:zoom-in-75 motion-safe:group-data-selected/color:duration-150';

/**
 * Picks a palette color: a radio group of named swatches. Every swatch is named by the palette entry
 * (`labels.colorName`), the checked one has a solid border and a check, and the name is also shown as
 * text. Mount `LabelColorCustom` inside it to also accept a hex color.
 */
export function LabelColorPicker({
  value,
  defaultValue,
  onValueChange,
  labels,
  palette,
  children,
}: {
  value?: LabelColor;
  defaultValue?: LabelColor;
  onValueChange?: (color: LabelColor) => void;
  /** Strings for this picker. Inside a root they are layered over the root's `labels`. */
  labels?: Partial<LabelPickerCreateLabels>;
  /** The swatches to offer. Defaults to the root's palette. */
  palette?: readonly PaletteEntry[];
  children?: ReactNode;
}) {
  const state = useLabelColorPickerState({ value, defaultValue, onValueChange, labels, palette });
  const options = useColorOptions(state);
  const { colorLabel } = state.strings;
  const labelId = useId();
  const selected =
    options.find((option) => option.entry.token === state.radioValue)?.name ??
    ('hex' in state.color ? state.color.hex : '');
  return (
    <LabelColorStateProvider value={state}>
      <div data-slot="label-picker-color-picker" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span id={labelId} className="font-medium">
            {colorLabel}
          </span>
          <span data-slot="label-picker-color-name" className="truncate text-muted-foreground">
            {selected}
          </span>
        </div>
        <RadioGroup
          aria-labelledby={labelId}
          value={state.radioValue || null}
          onChange={state.pickToken}
          className="flex w-auto flex-wrap gap-2.5 p-0.5"
        >
          {options.map(({ entry, name }) => (
            <Radio
              key={entry.token}
              value={entry.token}
              aria-label={name}
              data-slot="label-picker-color-option"
              onClick={() => state.reselectToken(entry.token)}
              ref={cssColorRef(paletteFill(entry.className) ? undefined : entry.color)}
              className={cn(optionClass, paletteFill(entry.className) ?? 'bg-(--label-color)')}
            >
              <span aria-hidden="true" data-slot="label-picker-color-check" className={checkClass}>
                <IconPlaceholder
                  lucide="CheckIcon"
                  tabler="IconCheck"
                  hugeicons="Tick02Icon"
                  phosphor="CheckIcon"
                  remixicon="RiCheckLine"
                  className="size-3"
                />
              </span>
            </Radio>
          ))}
        </RadioGroup>
        {children}
      </div>
    </LabelColorStateProvider>
  );
}

function FieldRow({
  id,
  label,
  slot,
  children,
}: {
  id: string;
  label: string;
  slot?: string;
  children: ReactNode;
}) {
  return (
    <div data-slot={slot} className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
    </div>
  );
}

/** A hex field for `LabelColorPicker`. A valid hex becomes the color and unchecks the swatches. */
export function LabelColorCustom() {
  const state = useLabelColorStateContext();
  const { customColorLabel, customColorHint, customColorPlaceholder, invalidHex } = state.strings;
  const id = useId();
  const messageId = `${id}-message`;
  const showError = state.customInvalid && state.customTouched;
  const preview = 'hex' in state.color ? state.color : null;
  return (
    <FieldRow id={id} label={customColorLabel} slot="label-picker-color-custom">
      <div className="flex items-center gap-2">
        {preview && <LabelSwatch color={preview} className="size-5" />}
        <Input
          id={id}
          data-slot="label-picker-color-custom-input"
          value={state.customText}
          onChange={(event) => state.typeCustom(event.target.value)}
          onBlur={state.touchCustom}
          placeholder={customColorPlaceholder}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={showError || undefined}
          aria-describedby={messageId}
          className="font-mono"
        />
      </div>
      <p
        id={messageId}
        data-slot="label-picker-color-custom-message"
        className={showError ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
      >
        {showError ? invalidHex : customColorHint}
      </p>
    </FieldRow>
  );
}

// React Aria only describes a dialog whose role is `alertdialog`, so the description is linked by hand:
// the dialog element gets `aria-describedby` once the header is mounted inside it.
const DescriptionIdContext = createContext('');

function CreateDescription({ children }: { children: ReactNode }) {
  const id = useContext(DescriptionIdContext);
  useEffect(() => {
    document.getElementById(id)?.closest('[role="dialog"]')?.setAttribute('aria-describedby', id);
  }, [id]);
  return <DialogDescription id={id}>{children}</DialogDescription>;
}

// The parts of the Create dialog render inside the root, which is a React Aria ComboBox. The ComboBox
// hands its button, input, label and text to the closest such element, so without this reset the
// dialog's Button, Input and Dialog would all become the ComboBox's own.
function ResetComboBoxContexts({ children }: { children: ReactNode }) {
  return (
    <ButtonContext value={null}>
      <InputContext value={null}>
        <LabelContext value={null}>
          <TextContext value={null}>
            <GroupContext value={null}>
              <FieldErrorContext value={null}>
                <PopoverContext value={null}>
                  <OverlayTriggerStateContext value={null}>{children}</OverlayTriggerStateContext>
                </PopoverContext>
              </FieldErrorContext>
            </GroupContext>
          </TextContext>
        </LabelContext>
      </InputContext>
    </ButtonContext>
  );
}

// React Aria builds the ComboBox collection by rendering its children a second time into a detached
// tree. A Modal there would mount a second overlay that hides the real one, so the dialog only
// renders once its marker is connected to the real document.
// Gives focus back to the opener once this dialog (found by its description) left the document.
function giveFocusBack(descriptionId: string, getOpener: () => HTMLElement | null) {
  let frames = 0;
  const tick = () => {
    if (document.getElementById(descriptionId) && frames < 60) {
      frames += 1;
      requestAnimationFrame(tick);
      return;
    }
    getOpener()?.focus();
  };
  requestAnimationFrame(tick);
}

function useInRealDocument() {
  const [real, setReal] = useState(false);
  const ref = useCallback((element: HTMLSpanElement | null) => {
    if (element?.isConnected) setReal(true);
  }, []);
  return { ref, real };
}

function CreateHeader() {
  const strings = useLabelPickerStrings();
  return (
    <DialogHeader>
      <DialogTitle>{strings.createTitle}</DialogTitle>
      <CreateDescription>{strings.createDescription}</CreateDescription>
    </DialogHeader>
  );
}

function CreateNameField({ form }: { form: CreateFormState }) {
  const strings = useLabelPickerStrings();
  const nameError = form.error?.field === 'name' ? form.error.message : null;
  // autoFocus runs during commit, before the dialog's focus scope is registered, so an outer
  // dialog's focus containment can take focus back. Focus again once the scope is in place.
  useEffect(() => {
    document.getElementById(form.nameId)?.focus();
  }, [form.nameId]);
  return (
    <FieldRow id={form.nameId} label={strings.nameLabel}>
      <Input
        id={form.nameId}
        data-slot="label-picker-create-name"
        autoFocus
        autoComplete="off"
        value={form.name}
        onChange={(event) => form.setName(event.target.value)}
        aria-invalid={nameError ? true : undefined}
        aria-describedby={nameError ? form.errorId : undefined}
      />
      {nameError && <CreateFieldError id={form.errorId}>{nameError}</CreateFieldError>}
    </FieldRow>
  );
}

function CreateFooter({ form }: { form: CreateFormState }) {
  const strings = useLabelPickerStrings();
  return (
    <DialogFooter>
      <Button type="button" variant="outline" isDisabled={form.pending} onPress={form.cancel}>
        {strings.createCancel}
      </Button>
      <Button type="submit" isPending={form.pending}>
        {form.pending && (
          <IconPlaceholder
            lucide="Loader2Icon"
            tabler="IconLoader"
            hugeicons="Loading03Icon"
            phosphor="SpinnerIcon"
            remixicon="RiLoaderLine"
            className="motion-safe:animate-spin"
          />
        )}
        {form.pending ? strings.createPending : strings.createSubmit}
      </Button>
    </DialogFooter>
  );
}

function CreateColors() {
  return (
    <LabelColorPicker>
      <LabelColorCustom />
    </LabelColorPicker>
  );
}

function CreateForm({ name }: { name: string }) {
  return (
    <CreateFormShell
      name={name}
      Header={CreateHeader}
      NameField={CreateNameField}
      Colors={CreateColors}
      Footer={CreateFooter}
    />
  );
}

/**
 * A dialog to create a label with a name and a color. Mount it once inside the root: with it the
 * Create row opens the dialog (with the typed text as the name) instead of creating right away, and
 * `LabelPickerCreateTrigger` or `useLabelPicker().createDialog.openDialog()` open it from anywhere.
 * It needs `onCreate` on the root. Validation (empty or taken name) is shown inline, a rejected
 * `onCreate` keeps the dialog open with an error, and the dialog cannot be dismissed while pending.
 */
export function LabelPickerCreateDialog({
  onOpenChange,
}: {
  /** Called after the dialog opened or closed. */
  onOpenChange?: (open: boolean) => void;
}) {
  const { ref, real } = useInRealDocument();
  const root = useCreateDialogRoot(onOpenChange, real);
  const descriptionId = useId();
  const getOpener = useRef(root.getOpener);
  useEffect(() => {
    getOpener.current = root.getOpener;
  });
  useEffect(() => {
    if (!real || !root.open) return;
    // React Aria gives focus back to its own trigger, and when the dialog opens from the Create row
    // the field is made inert meanwhile: give focus back once the overlay is gone.
    return () => giveFocusBack(descriptionId, () => getOpener.current());
  }, [real, root.open, descriptionId]);
  return (
    <ResetComboBoxContexts>
      <span ref={ref} hidden />
      {real && (
        <Dialog
          isOpen={root.open}
          onOpenChange={root.onOpenChange}
          isKeyboardDismissDisabled={root.pending}
          showCloseButton={false}
        >
          <DescriptionIdContext value={descriptionId}>
            <CreateForm name={root.name} />
          </DescriptionIdContext>
        </Dialog>
      )}
    </ResetComboBoxContexts>
  );
}

/** A button that opens the Create dialog. Its text is `labels.createTrigger`. */
export function LabelPickerCreateTrigger({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const { createDialog } = useLabelPickerInternals();
  const { disabled } = useMultiSelect();
  const strings = useLabelPickerStrings();
  return (
    <ResetComboBoxContexts>
      <Button
        type="button"
        variant="outline"
        data-slot="label-picker-create-trigger"
        className={className}
        isDisabled={disabled}
        onPress={() => createDialog.openDialog()}
      >
        {children ?? strings.createTrigger}
      </Button>
    </ResetComboBoxContexts>
  );
}
