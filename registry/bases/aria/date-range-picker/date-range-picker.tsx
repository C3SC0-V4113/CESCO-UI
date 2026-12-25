'use client';

import { GregorianCalendar, parseDate, toCalendar, type DateValue } from '@internationalized/date';
import { cn } from 'cn';
import {
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ContextType,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { Dialog, I18nProvider, RangeCalendarStateContext, useLocale } from 'react-aria-components';

import { Button } from '@/registry/bases/aria/ui/button';
import { RangeCalendar } from '@/registry/bases/aria/ui/calendar';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/aria/ui/input-group';
import { Popover } from '@/registry/bases/aria/ui/popover';
import { DatePickerHydrationGate } from '@/registry/shared/components/date-picker';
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
import { withGregory, WEEK_START_NAMES } from '@/registry/shared/lib/date-intl';
import { addDays, clampIso, startOfWeek } from '@/registry/shared/lib/date-iso';
import { rangeHasUnavailableDay, sortDateRange } from '@/registry/shared/lib/date-range-presets';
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
  const { locale: providerLocale } = useLocale();
  // The calendar announces the chosen day itself. Presets and rejected text still use the live region.
  const { context, announcement } = useDateRangePickerCore(props, {
    fallbackLocale: providerLocale,
    announceCalendarSelection: false,
  });

  return (
    <DateRangePickerContextProvider value={context}>
      <div data-slot={dataSlot} className={cn('w-full', className)}>
        {children}
        <DateRangePickerSupport announcement={announcement} />
      </div>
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

type DateRangePickerClearProps = Omit<
  ComponentProps<typeof InputGroupButton>,
  'type' | 'isDisabled' | 'ref'
>;

/** Empties both dates and moves focus to the start input. It is not rendered while the field is empty. */
function DateRangePickerClear({
  'aria-label': ariaLabel = 'Clear dates',
  children,
  onPress,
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

type DateRangePickerTriggerProps = Omit<
  ComponentProps<typeof InputGroupButton>,
  'type' | 'isDisabled' | 'ref'
> & {
  ref?: Ref<HTMLButtonElement>;
};

/** The button that opens the calendar. Its name defaults to "Choose dates"; name it per field when a page has several. */
function DateRangePickerTrigger({
  ref,
  'aria-label': ariaLabel = 'Choose dates',
  children,
  onPress,
  ...props
}: DateRangePickerTriggerProps) {
  const { open, setOpen, disabled, readOnly, triggerRef } = useDateRangePickerContext();
  const setRefs = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        ref={setRefs}
        data-slot="date-range-picker-trigger"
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

type DateRangePickerContentProps = ComponentProps<'div'>;

/**
 * The dialog. Native div attributes go to the layout element inside it, except `aria-label`, which
 * names the dialog. The close button keeps a way out for touch screen reader users.
 */
function DateRangePickerContent({
  className,
  children,
  'aria-label': ariaLabel = 'Choose dates',
  ...props
}: DateRangePickerContentProps) {
  const { labels, open, setOpen, triggerRef } = useDateRangePickerContext();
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
            data-slot="date-range-picker-content"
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
  'type' | 'isDisabled' | 'children'
> & {
  preset: DateRangePreset;
};

function DateRangePickerPreset({ preset, onPress, ...props }: DateRangePickerPresetProps) {
  const { label, disabled, select } = useDateRangePreset(preset);
  return (
    <Button
      variant="outline"
      size="sm"
      data-slot="date-range-picker-preset"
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

type RangeCalendarState = NonNullable<ContextType<typeof RangeCalendarStateContext>>;

const subscribeToNothing = () => () => {};
const getPageDirection = () => (document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
const getServerDirection = () => 'ltr';

/**
 * Renders inside a cell, where React Aria's calendar state is in context, and links it to the root:
 * the anchor (the day picked while the end is still to be chosen) becomes the draft, the day that
 * has focus is kept for Home and End, and when the root drops an unfinished click (clear, reset, a
 * preset) the anchor goes too.
 */
function CalendarBridge({
  focusedRef,
  stateRef,
}: {
  focusedRef: RefObject<string | null>;
  stateRef: RefObject<RangeCalendarState | null>;
}) {
  const state = useContext(RangeCalendarStateContext);
  const { setDraft, draftEpoch } = useDateRangePickerContext();
  const anchor = state?.anchorDate
    ? toCalendar(state.anchorDate, new GregorianCalendar()).toString()
    : null;
  const focusedDay = state?.focusedDate
    ? toCalendar(state.focusedDate, new GregorianCalendar()).toString()
    : null;
  // The calendar already announces the anchor, so the root only tracks it.
  useEffect(() => setDraft(anchor), [anchor, setDraft]);
  useEffect(() => {
    focusedRef.current = focusedDay;
  }, [focusedDay, focusedRef]);
  useEffect(() => {
    stateRef.current = state ?? null;
  });
  const seenEpoch = useRef(draftEpoch);
  useEffect(() => {
    if (seenEpoch.current === draftEpoch) return;
    seenEpoch.current = draftEpoch;
    state?.setAnchorDate(null);
  }, [draftEpoch, state]);
  return null;
}

function DateRangePickerCalendar(props: DateRangePickerCalendarProps) {
  const { locale } = useDateRangePickerContext();
  return (
    // React Aria reads the calendar system from the locale and the app may use another, so force Gregorian.
    <I18nProvider locale={withGregory(locale)}>
      <DateRangePickerCalendarBody {...props} />
    </I18nProvider>
  );
}

function DateRangePickerCalendarBody({
  captionLayout,
  numberOfMonths,
  showWeekNumber,
  className,
}: DateRangePickerCalendarProps) {
  const {
    value,
    min,
    max,
    locale,
    weekStartsOn,
    dir,
    labels,
    announce,
    clearDraft,
    isUnavailable,
    unavailableRule,
    selectRange,
    today,
  } = useDateRangePickerContext();
  // The grid is laid out with the direction of the page unless the app overrides it, while React
  // Aria moves focus by the direction of the locale. This is the one direction both follow.
  const { direction: localeDirection } = useLocale();
  const pageDirection = useSyncExternalStore(
    subscribeToNothing,
    getPageDirection,
    getServerDirection
  );
  const direction = dir ?? pageDirection;
  // The day React Aria has focused, which differs from `focused` when it clamps a move.
  const focusedRef = useRef<string | null>(null);
  const stateRef = useRef<RangeCalendarState | null>(null);
  // Read once per open, so a page left open past midnight is right the next time it opens.
  const [todayAtOpen] = useState(today);
  const months = useDateRangeMonths(numberOfMonths);
  // The calendar gets the ends in order, so a typed end before the start still shows. A range with
  // only one end shows nothing selected: React Aria's calendar cannot hold half a range.
  const { start, end } = sortDateRange(value);
  // The focused day is controlled so Home and End can follow the WAI-ARIA grid pattern.
  const [focused, setFocused] = useState(() => clampIso(start ?? end ?? todayAtOpen, min, max));
  // An unfinished click does not outlive the calendar.
  useEffect(() => clearDraft, [clearDraft]);

  return (
    <div
      data-slot="date-range-picker-calendar"
      lang={locale}
      dir={direction}
      onKeyDownCapture={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (!(event.target instanceof HTMLElement) || !event.target.closest('[role="grid"]')) {
          return;
        }
        // React Aria moves Home and End to the first and last day of the month. The other bases
        // move to the start and end of the week, so do the same here.
        if (event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          event.stopPropagation();
          const weekStart = startOfWeek(focusedRef.current ?? focused, weekStartsOn);
          setFocused(clampIso(event.key === 'Home' ? weekStart : addDays(weekStart, 6), min, max));
          return;
        }
        // React Aria reads the arrows with the direction of the locale. When the grid is laid out
        // the other way, the arrow that points toward the next day is the other one. React Aria's own
        // move is used, on this same event, so it keeps its handling of days it cannot focus.
        if (
          direction !== localeDirection &&
          (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        ) {
          const state = stateRef.current;
          if (!state) return;
          event.preventDefault();
          event.stopPropagation();
          const towardEnd = (event.key === 'ArrowRight') === (direction === 'ltr');
          if (towardEnd) state.focusNextDay();
          else state.focusPreviousDay();
        }
      }}
    >
      <RangeCalendar
        autoFocus
        focusedValue={parseDate(focused)}
        onFocusChange={(next: DateValue) =>
          setFocused(toCalendar(next, new GregorianCalendar()).toString())
        }
        value={start && end ? { start: parseDate(start), end: parseDate(end) } : null}
        onChange={(next) => {
          const from = toCalendar(next.start, new GregorianCalendar()).toString();
          const to = toCalendar(next.end, new GregorianCalendar()).toString();
          // React Aria only looks for unavailable days near the first click, so a range picked
          // across months can still hold one. Refuse it and say why.
          if (unavailableRule && rangeHasUnavailableDay(from, to, unavailableRule)) {
            announce(labels.rangeUnavailable);
            return;
          }
          selectRange(from, to);
        }}
        minValue={min ? parseDate(min) : undefined}
        maxValue={max ? parseDate(max) : undefined}
        isDateUnavailable={(date) => isUnavailable(date.toString())}
        firstDayOfWeek={WEEK_START_NAMES[weekStartsOn]}
        captionLayout={captionLayout}
        numberOfMonths={months}
        showWeekNumber={showWeekNumber}
        renderCell={({ date, defaultChildren }) => (
          <>
            {defaultChildren}
            {date.day === 15 && <CalendarBridge focusedRef={focusedRef} stateRef={stateRef} />}
          </>
        )}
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
