'use client';

import { cn } from 'cn';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { useRef, type ComponentProps, type ReactNode, type Ref } from 'react';
import { type DayButton } from 'react-day-picker';

import { Button } from '@/registry/bases/radix/ui/button';
import { Calendar, CalendarDayButton } from '@/registry/bases/radix/ui/calendar';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/radix/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/radix/ui/popover';
import { DatePickerHydrationGate } from '@/registry/shared/components/date-picker';
import { findFocusableDay, useFocusRef } from '@/registry/shared/components/date-picker-rdp';
import {
  DateRangePickerContextProvider,
  DateRangePickerSeparator,
  DateRangePickerSupport,
  useDateRangeInputProps,
  useDateRangeMonths,
  useDateRangePicker,
  useDateRangePickerContext,
  useDateRangePickerCore,
  useDateRangePreset,
  type DateRangeField,
  type DateRangePickerCalendarProps,
  type DateRangePickerCoreProps,
} from '@/registry/shared/components/date-range-picker';
import { useDateRangePickerDayPicker } from '@/registry/shared/components/date-range-picker-rdp';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import type { DateRangePreset } from '@/registry/shared/lib/date-range-presets';

export { useDateRangePicker, DateRangePickerSeparator };
export type {
  DateRangeField,
  DateRangeInvalidReason,
  DateRangePickerCalendarProps,
  DateRangePickerCoreProps,
  DateRangePickerState,
  DateRangeTextRejectReason,
  DateRangeValue,
} from '@/registry/shared/components/date-range-picker';
export type { DateRangePickerLabels } from '@/registry/shared/lib/date-range-picker-labels';
export type { PresetContext } from '@/registry/shared/lib/date-presets';
export type { DateRangeIso, DateRangePreset } from '@/registry/shared/lib/date-range-presets';
export { getDefaultDateRangePresets } from '@/registry/shared/lib/date-range-presets';

type DateRangePickerProps = DateRangePickerCoreProps & {
  'data-slot'?: string;
  className?: string;
  /** The parts of the picker: a `DateRangePickerGroup` and a `DateRangePickerContent`. */
  children: ReactNode;
};

function DateRangePicker({
  'data-slot': dataSlot = 'date-range-picker',
  className,
  children,
  ...props
}: DateRangePickerProps) {
  const { context, announcement } = useDateRangePickerCore(props);

  return (
    <DateRangePickerContextProvider value={context}>
      <Popover open={context.open} onOpenChange={(open) => context.setOpen(open)} modal>
        <div data-slot={dataSlot} className={cn('w-full', className)}>
          {children}
          <DateRangePickerSupport announcement={announcement} />
        </div>
      </Popover>
    </DateRangePickerContextProvider>
  );
}

function DateRangePickerGroup({ className, ...props }: ComponentProps<typeof InputGroup>) {
  return <InputGroup className={className} {...props} />;
}

/**
 * Native input attributes (`id`, `aria-*`, `placeholder`, `autoComplete`, `className`, events, `ref`).
 * The picker owns the value, type, input mode and name, so those props are not accepted.
 */
type DateRangePickerInputProps = Omit<
  ComponentProps<typeof InputGroupInput>,
  'ref' | 'type' | 'value' | 'defaultValue' | 'inputMode' | 'name' | 'min' | 'max' | 'step' | 'dir'
> & {
  ref?: Ref<HTMLInputElement>;
};

function DateRangePickerInput({
  field,
  ref,
  id,
  onBlur,
  onFocus,
  onChange,
  onKeyDown,
  placeholder,
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: DateRangePickerInputProps & { field: DateRangeField }) {
  const inputProps = useDateRangeInputProps(field, {
    ref,
    id,
    onBlur,
    onFocus,
    onChange,
    onKeyDown,
    placeholder,
    'aria-describedby': ariaDescribedBy,
  });
  return (
    <InputGroupInput
      {...inputProps}
      aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : DEFAULT_INPUT_NAMES[field])}
      aria-labelledby={ariaLabelledBy}
      {...props}
    />
  );
}

const DEFAULT_INPUT_NAMES = { start: 'Start date', end: 'End date' } as const;

/** The start date input. Its name defaults to "Start date"; use `aria-labelledby` or a `<label>` to name it yourself. */
function DateRangePickerStartInput(props: DateRangePickerInputProps) {
  return <DateRangePickerInput field="start" {...props} />;
}

/** The end date input. Its name defaults to "End date". */
function DateRangePickerEndInput(props: DateRangePickerInputProps) {
  return <DateRangePickerInput field="end" {...props} />;
}

type DateRangePickerClearProps = Omit<ComponentProps<typeof InputGroupButton>, 'type' | 'disabled'>;

/** Empties both dates and moves focus to the start input. It is not rendered while the field is empty. */
function DateRangePickerClear({
  'aria-label': ariaLabel = 'Clear dates',
  children,
  onClick,
  ...props
}: DateRangePickerClearProps) {
  const { value, clear, disabled, readOnly } = useDateRangePickerContext();
  if ((value.start === null && value.end === null) || disabled || readOnly) return null;
  return (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        data-slot="date-range-picker-clear"
        variant="ghost"
        size="icon-xs"
        aria-label={ariaLabel}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) clear();
        }}
      >
        {children ?? (
          <IconPlaceholder
            lucide="XIcon"
            tabler="IconX"
            hugeicons="Cancel01Icon"
            phosphor="XIcon"
            remixicon="RiCloseLine"
          />
        )}
      </InputGroupButton>
    </InputGroupAddon>
  );
}

type DateRangePickerTriggerProps = Omit<
  ComponentProps<typeof InputGroupButton>,
  'type' | 'disabled' | 'render' | 'ref'
> & {
  ref?: Ref<HTMLButtonElement>;
};

/** The button that opens the calendar. Its name defaults to "Choose dates"; name it per field when a page has several. */
function DateRangePickerTrigger({
  ref,
  'aria-label': ariaLabel = 'Choose dates',
  children,
  ...props
}: DateRangePickerTriggerProps) {
  const { disabled, readOnly, triggerRef } = useDateRangePickerContext();
  const setRefs = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <InputGroupAddon align="inline-end">
      <PopoverTrigger asChild>
        <InputGroupButton
          ref={setRefs}
          data-slot="date-range-picker-trigger"
          variant="ghost"
          size="icon-xs"
          aria-label={ariaLabel}
          disabled={disabled || readOnly}
          {...props}
        >
          {children ?? (
            <IconPlaceholder
              lucide="CalendarIcon"
              tabler="IconCalendar"
              hugeicons="Calendar03Icon"
              phosphor="CalendarBlankIcon"
              remixicon="RiCalendarLine"
            />
          )}
        </InputGroupButton>
      </PopoverTrigger>
    </InputGroupAddon>
  );
}

type DateRangePickerContentProps = ComponentProps<'div'>;

/**
 * The dialog. Native div attributes go to the layout element inside it, except `aria-label`, which
 * names the dialog. The close button is the way out for touch screen reader users and keeps focus inside.
 */
function DateRangePickerContent({
  className,
  children,
  'aria-label': ariaLabel = 'Choose dates',
  ...props
}: DateRangePickerContentProps) {
  const { labels, triggerRef } = useDateRangePickerContext();
  const layoutRef = useRef<HTMLDivElement>(null);
  return (
    <PopoverContent
      align="end"
      aria-label={ariaLabel}
      onOpenAutoFocus={(event) => {
        // Land on the day, not on the first preset.
        event.preventDefault();
        findFocusableDay(layoutRef.current)?.focus();
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        triggerRef.current?.focus();
      }}
      className="max-h-(--radix-popover-content-available-height) w-auto max-w-[calc(100vw-1rem)] overflow-y-auto motion-reduce:animate-none! motion-reduce:transition-none!"
    >
      <DatePickerHydrationGate>
        <div
          ref={layoutRef}
          data-slot="date-range-picker-content"
          className={cn('flex flex-col gap-2 md:flex-row', className)}
          {...props}
        >
          {children}
        </div>
        <PopoverPrimitive.Close asChild>
          <Button type="button" variant="ghost" size="sm">
            {labels.close}
          </Button>
        </PopoverPrimitive.Close>
      </DatePickerHydrationGate>
    </PopoverContent>
  );
}

type DateRangePickerPresetsProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The presets to show. Defaults to Today, Yesterday, Last 7 days, Last 30 days, This week, This month, Last month and Year to date. */
  presets?: DateRangePreset[];
  /** Compose your own `DateRangePickerPreset` buttons instead of the list. */
  children?: ReactNode;
};

/** A group of buttons that each pick a range of dates. They are actions, not a selection. */
function DateRangePickerPresets({
  presets,
  children,
  className,
  'aria-label': ariaLabel = 'Presets',
  ...props
}: DateRangePickerPresetsProps) {
  const { defaultPresets } = useDateRangePickerContext();
  return (
    <div
      role="group"
      data-slot="date-range-picker-presets"
      aria-label={ariaLabel}
      className={cn('flex flex-wrap gap-1 md:w-32 md:flex-col md:flex-nowrap', className)}
      {...props}
    >
      {children ??
        (presets ?? defaultPresets).map((preset) => (
          <DateRangePickerPreset key={preset.id} preset={preset} />
        ))}
    </div>
  );
}

type DateRangePickerPresetProps = Omit<
  ComponentProps<typeof Button>,
  'type' | 'disabled' | 'children'
> & {
  preset: DateRangePreset;
};

function DateRangePickerPreset({ preset, onClick, ...props }: DateRangePickerPresetProps) {
  const { label, disabled, select } = useDateRangePreset(preset);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-slot="date-range-picker-preset"
      {...props}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) select();
      }}
    >
      {label}
    </Button>
  );
}

// The shipped Radix calendar attaches the ref itself, but base-nova's does not. The same wrapper keeps
// both bases identical, so arrow keys always move DOM focus along with react-day-picker's focus.
function FocusingDayButton({ modifiers, ...props }: ComponentProps<typeof DayButton>) {
  const ref = useFocusRef(modifiers.focused);
  // The prop type of the vendored button does not list `ref`, but a React 19 function component receives it.
  const refProps = { ref };
  return <CalendarDayButton modifiers={modifiers} {...props} {...refProps} />;
}

const calendarComponents = { DayButton: FocusingDayButton };

function DateRangePickerCalendar({
  captionLayout,
  numberOfMonths,
  showWeekNumber,
  className,
}: DateRangePickerCalendarProps) {
  const dayPicker = useDateRangePickerDayPicker();
  const months = useDateRangeMonths(numberOfMonths);
  return (
    <div data-slot="date-range-picker-calendar">
      <Calendar
        mode="range"
        {...dayPicker}
        captionLayout={captionLayout}
        numberOfMonths={months}
        showWeekNumber={showWeekNumber}
        components={calendarComponents}
        className={cn(
          'pointer-coarse:[--cell-size:min(--spacing(10),calc((100vw_-_4rem)/7))]',
          className
        )}
      />
    </div>
  );
}

export {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerEndInput,
  DateRangePickerGroup,
  DateRangePickerStartInput,
  DateRangePickerPreset,
  DateRangePickerPresets,
  DateRangePickerTrigger,
};
export type {
  DateRangePickerClearProps,
  DateRangePickerContentProps,
  DateRangePickerInputProps,
  DateRangePickerPresetProps,
  DateRangePickerPresetsProps,
  DateRangePickerProps,
  DateRangePickerTriggerProps,
};
