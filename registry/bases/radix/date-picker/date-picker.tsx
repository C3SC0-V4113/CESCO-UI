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
import {
  DatePickerContextProvider,
  DatePickerHydrationGate,
  DatePickerSupport,
  useDatePicker,
  useDatePickerContext,
  useDatePickerCore,
  useDatePickerInputProps,
  useDatePreset,
  type DatePickerCalendarProps,
  type DatePickerCoreProps,
} from '@/registry/shared/components/date-picker';
import {
  findFocusableDay,
  useDatePickerDayPicker,
  useFocusRef,
} from '@/registry/shared/components/date-picker-rdp';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import type { DatePreset } from '@/registry/shared/lib/date-presets';

export { useDatePicker };
export type {
  DateInvalidReason,
  DatePickerCalendarProps,
  DatePickerCoreProps,
  DatePickerState,
  DateTextRejectReason,
} from '@/registry/shared/components/date-picker';
export type { DatePickerLabels } from '@/registry/shared/lib/date-picker-labels';
export type { DatePreset, PresetContext } from '@/registry/shared/lib/date-presets';
export { getDefaultDatePresets } from '@/registry/shared/lib/date-presets';

type DatePickerProps = DatePickerCoreProps & {
  'data-slot'?: string;
  className?: string;
  /** The parts of the picker: a `DatePickerGroup` and a `DatePickerContent`. */
  children: ReactNode;
};

function DatePicker({
  'data-slot': dataSlot = 'date-picker',
  className,
  children,
  ...props
}: DatePickerProps) {
  const { context, announcement } = useDatePickerCore(props);

  return (
    <DatePickerContextProvider value={context}>
      <Popover open={context.open} onOpenChange={(open) => context.setOpen(open)} modal>
        <div data-slot={dataSlot} className={cn('w-full', className)}>
          {children}
          <DatePickerSupport announcement={announcement} />
        </div>
      </Popover>
    </DatePickerContextProvider>
  );
}

function DatePickerGroup({ className, ...props }: ComponentProps<typeof InputGroup>) {
  return <InputGroup className={className} {...props} />;
}

/**
 * Native input attributes (`id`, `aria-*`, `placeholder`, `autoComplete`, `className`, events, `ref`).
 * The picker owns the value, type, input mode and name, so those props are not accepted.
 */
type DatePickerInputProps = Omit<
  ComponentProps<typeof InputGroupInput>,
  'ref' | 'type' | 'value' | 'defaultValue' | 'inputMode' | 'name' | 'min' | 'max' | 'step' | 'dir'
> & {
  ref?: Ref<HTMLInputElement>;
};

function DatePickerInput({
  ref,
  id,
  onBlur,
  onFocus,
  onChange,
  onKeyDown,
  placeholder,
  'aria-describedby': ariaDescribedBy,
  ...props
}: DatePickerInputProps) {
  const inputProps = useDatePickerInputProps({
    ref,
    id,
    onBlur,
    onFocus,
    onChange,
    onKeyDown,
    placeholder,
    'aria-describedby': ariaDescribedBy,
  });
  return <InputGroupInput {...inputProps} {...props} />;
}

type DatePickerClearProps = Omit<ComponentProps<typeof InputGroupButton>, 'type' | 'disabled'>;

/** Empties the field and moves focus to the input. It is not rendered while the field is empty. */
function DatePickerClear({
  'aria-label': ariaLabel = 'Clear date',
  children,
  onClick,
  ...props
}: DatePickerClearProps) {
  const { value, clear, disabled, readOnly } = useDatePickerContext();
  if (value == null || disabled || readOnly) return null;
  return (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        data-slot="date-picker-clear"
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

type DatePickerTriggerProps = Omit<
  ComponentProps<typeof InputGroupButton>,
  'type' | 'disabled' | 'render' | 'ref'
> & {
  ref?: Ref<HTMLButtonElement>;
};

/** The button that opens the calendar. Its name defaults to "Choose date"; name it per field when a page has several. */
function DatePickerTrigger({
  ref,
  'aria-label': ariaLabel = 'Choose date',
  children,
  ...props
}: DatePickerTriggerProps) {
  const { disabled, readOnly, triggerRef } = useDatePickerContext();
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
          data-slot="date-picker-trigger"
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

type DatePickerContentProps = ComponentProps<'div'>;

/**
 * The dialog. Native div attributes go to the layout element inside it, except `aria-label`, which
 * names the dialog. The close button is the way out for touch screen reader users and keeps focus inside.
 */
function DatePickerContent({
  className,
  children,
  'aria-label': ariaLabel = 'Choose date',
  ...props
}: DatePickerContentProps) {
  const { labels, triggerRef } = useDatePickerContext();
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
          data-slot="date-picker-content"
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

type DatePickerPresetsProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The presets to show. Defaults to Today, Yesterday, Tomorrow and In 7 days. */
  presets?: DatePreset[];
  /** Compose your own `DatePickerPreset` buttons instead of the list. */
  children?: ReactNode;
};

/** A group of buttons that each pick a date. They are actions, not a selection. */
function DatePickerPresets({
  presets,
  children,
  className,
  'aria-label': ariaLabel = 'Presets',
  ...props
}: DatePickerPresetsProps) {
  const { defaultPresets } = useDatePickerContext();
  return (
    <div
      role="group"
      data-slot="date-picker-presets"
      aria-label={ariaLabel}
      className={cn('flex flex-wrap gap-1 md:w-32 md:flex-col md:flex-nowrap', className)}
      {...props}
    >
      {children ??
        (presets ?? defaultPresets).map((preset) => (
          <DatePickerPreset key={preset.id} preset={preset} />
        ))}
    </div>
  );
}

type DatePickerPresetProps = Omit<
  ComponentProps<typeof Button>,
  'type' | 'disabled' | 'children'
> & {
  preset: DatePreset;
};

function DatePickerPreset({ preset, onClick, ...props }: DatePickerPresetProps) {
  const { label, disabled, select } = useDatePreset(preset);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-slot="date-picker-preset"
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

function DatePickerCalendar({
  captionLayout,
  numberOfMonths,
  showWeekNumber,
  className,
}: DatePickerCalendarProps) {
  const dayPicker = useDatePickerDayPicker();
  return (
    <div data-slot="date-picker-calendar">
      <Calendar
        mode="single"
        required
        {...dayPicker}
        captionLayout={captionLayout}
        numberOfMonths={numberOfMonths}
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
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerPreset,
  DatePickerPresets,
  DatePickerTrigger,
};
export type {
  DatePickerClearProps,
  DatePickerContentProps,
  DatePickerInputProps,
  DatePickerPresetProps,
  DatePickerPresetsProps,
  DatePickerProps,
  DatePickerTriggerProps,
};
