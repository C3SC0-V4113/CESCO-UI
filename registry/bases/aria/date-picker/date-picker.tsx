'use client';

import { GregorianCalendar, parseDate, toCalendar, type DateValue } from '@internationalized/date';
import { cn } from 'cn';
import { useState, type ComponentProps, type ReactNode, type Ref } from 'react';
import { Dialog, I18nProvider, useLocale } from 'react-aria-components';

import { Button } from '@/registry/bases/aria/ui/button';
import { Calendar } from '@/registry/bases/aria/ui/calendar';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/aria/ui/input-group';
import { Popover } from '@/registry/bases/aria/ui/popover';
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
import { withGregory, WEEK_START_NAMES } from '@/registry/shared/lib/date-intl';
import { addDays, clampIso, startOfWeek } from '@/registry/shared/lib/date-iso';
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
  const { locale: providerLocale } = useLocale();
  // The calendar announces the chosen day itself. Presets and rejected text still use the live region.
  const { context, announcement } = useDatePickerCore(props, {
    fallbackLocale: providerLocale,
    announceCalendarSelection: false,
  });

  return (
    <DatePickerContextProvider value={context}>
      <div data-slot={dataSlot} className={cn('w-full', className)}>
        {children}
        <DatePickerSupport announcement={announcement} />
      </div>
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

type DatePickerClearProps = Omit<
  ComponentProps<typeof InputGroupButton>,
  'type' | 'isDisabled' | 'ref'
>;

/** Empties the field and moves focus to the input. It is not rendered while the field is empty. */
function DatePickerClear({
  'aria-label': ariaLabel = 'Clear date',
  children,
  onPress,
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
        onPress={(event) => {
          onPress?.(event);
          clear();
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
  'type' | 'isDisabled' | 'ref'
> & {
  ref?: Ref<HTMLButtonElement>;
};

/** The button that opens the calendar. Its name defaults to "Choose date"; name it per field when a page has several. */
function DatePickerTrigger({
  ref,
  'aria-label': ariaLabel = 'Choose date',
  children,
  onPress,
  ...props
}: DatePickerTriggerProps) {
  const { open, setOpen, disabled, readOnly, triggerRef } = useDatePickerContext();
  const setRefs = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        ref={setRefs}
        data-slot="date-picker-trigger"
        variant="ghost"
        size="icon-xs"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        isDisabled={disabled || readOnly}
        {...props}
        onPress={(event) => {
          onPress?.(event);
          setOpen(!open);
        }}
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
    </InputGroupAddon>
  );
}

type DatePickerContentProps = ComponentProps<'div'>;

/**
 * The dialog. Native div attributes go to the layout element inside it, except `aria-label`, which
 * names the dialog. The close button keeps a way out for touch screen reader users.
 */
function DatePickerContent({
  className,
  children,
  'aria-label': ariaLabel = 'Choose date',
  ...props
}: DatePickerContentProps) {
  const { labels, open, setOpen, triggerRef } = useDatePickerContext();
  return (
    <Popover
      triggerRef={triggerRef}
      isOpen={open}
      onOpenChange={setOpen}
      placement="bottom end"
      className="w-auto max-w-[calc(100vw-1rem)] motion-reduce:animate-none! motion-reduce:transition-none!"
    >
      <Dialog aria-label={ariaLabel} className="flex flex-col gap-2.5 outline-hidden">
        <DatePickerHydrationGate>
          <div
            data-slot="date-picker-content"
            className={cn('flex flex-col gap-2 md:flex-row', className)}
            {...props}
          >
            {children}
          </div>
          <Button variant="ghost" size="sm" onPress={() => setOpen(false)}>
            {labels.close}
          </Button>
        </DatePickerHydrationGate>
      </Dialog>
    </Popover>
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
  'type' | 'isDisabled' | 'children'
> & {
  preset: DatePreset;
};

function DatePickerPreset({ preset, onPress, ...props }: DatePickerPresetProps) {
  const { label, disabled, select } = useDatePreset(preset);
  return (
    <Button
      variant="outline"
      size="sm"
      data-slot="date-picker-preset"
      {...props}
      isDisabled={disabled}
      onPress={(event) => {
        onPress?.(event);
        select();
      }}
    >
      {label}
    </Button>
  );
}

function DatePickerCalendar({
  captionLayout,
  numberOfMonths,
  showWeekNumber,
  className,
}: DatePickerCalendarProps) {
  const { value, min, max, locale, weekStartsOn, isUnavailable, selectDate, today } =
    useDatePickerContext();
  // Read once per open, so a page left open past midnight is right the next time it opens.
  const [todayAtOpen] = useState(today);
  // The focused day is controlled so Home and End can follow the WAI-ARIA grid pattern.
  const [focused, setFocused] = useState(() => clampIso(value ?? todayAtOpen, min, max));

  return (
    // React Aria reads the calendar system from the locale and the app may use another, so force Gregorian.
    <I18nProvider locale={withGregory(locale)}>
      <div
        data-slot="date-picker-calendar"
        lang={locale}
        onKeyDownCapture={(event) => {
          // React Aria moves Home and End to the first and last day of the month. The other bases
          // move to the start and end of the week, so do the same here.
          if (event.key !== 'Home' && event.key !== 'End') return;
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (!(event.target instanceof HTMLElement) || !event.target.closest('[role="grid"]')) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          const weekStart = startOfWeek(focused, weekStartsOn);
          setFocused(clampIso(event.key === 'Home' ? weekStart : addDays(weekStart, 6), min, max));
        }}
      >
        <Calendar
          autoFocus
          focusedValue={parseDate(focused)}
          onFocusChange={(next: DateValue) =>
            setFocused(toCalendar(next, new GregorianCalendar()).toString())
          }
          value={value ? parseDate(value) : null}
          onChange={(next: DateValue) =>
            selectDate(toCalendar(next, new GregorianCalendar()).toString())
          }
          minValue={min ? parseDate(min) : undefined}
          maxValue={max ? parseDate(max) : undefined}
          isDateUnavailable={(date) => isUnavailable(date.toString())}
          firstDayOfWeek={WEEK_START_NAMES[weekStartsOn]}
          captionLayout={captionLayout}
          numberOfMonths={numberOfMonths}
          showWeekNumber={showWeekNumber}
          className={cn(
            'pointer-coarse:[--cell-size:min(--spacing(10),calc((100vw_-_4rem)/7))]',
            className
          )}
        />
      </div>
    </I18nProvider>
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
