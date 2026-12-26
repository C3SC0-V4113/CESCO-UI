'use client';

import { cloneElement, isValidElement, type ComponentProps, type ReactNode } from 'react';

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
  type MultiSelectRootProps,
} from '@/registry/bases/aria/multi-select/multi-select';
import {
  LabelChipContent,
  LabelItemContent,
  LabelPickerProvider,
  LabelSwatch,
  useLabelPickerInternals,
  useLabelPickerRoot,
  useNextLabelColor,
  type LabelPickerRootProps,
} from '@/registry/shared/components/label-picker';
import { type Label, type LabelId } from '@/registry/shared/lib/label-palette';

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
