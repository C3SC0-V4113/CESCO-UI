'use client';

import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from 'react';

import {
  DatePickerLiveRegion,
  useAnnouncement,
  useDatePickerLimits,
  useDatePickerOpen,
  useDatePickerText,
  useDateTextInputProps,
  useFormReset,
  useIsomorphicLayoutEffect,
  type DatePickerAnnouncement,
  type DateTextInputBinding,
  type DatePickerInputHandlers,
} from './date-picker';
import { useDefaultLocale } from '../hooks/use-default-locale';
import { useMediaQuery } from '../hooks/use-media-query';
import { formatExampleText, formatIsoLong, formatIsoText, getWeekStartsOn } from '../lib/date-intl';
import { compareIso, isIso, normalizeIso, type WeekStart } from '../lib/date-iso';
import {
  DEFAULT_DATE_RANGE_PICKER_LABELS,
  type DateRangePickerLabels,
} from '../lib/date-range-picker-labels';
import {
  MAX_PRESET_DAYS,
  countRangeDays,
  getDefaultDateRangePresets,
  rangeHasUnavailableDay,
  type DateRangeIso,
  type DateRangePreset,
} from '../lib/date-range-presets';

/** The value of a range picker. Empty is `{ start: null, end: null }`, never a top-level `null`. */
export type DateRangeValue = { start: string | null; end: string | null };

/** Which input a string or an event belongs to. */
export type DateRangeField = 'start' | 'end';

/**
 * Why the committed range is not allowed. `'order'` is an end before the start. The field keeps the
 * value as typed and lets the schema report it.
 */
export type DateRangeInvalidReason = 'out-of-range' | 'unavailable' | 'order';

/** Why typed text was not committed. Only text that is not a date is rejected. */
export type DateRangeTextRejectReason = 'unparseable';

/** Props shared by every base's `DateRangePicker` root. The value is `{ start, end }` with ISO dates or `null`. */
export type DateRangePickerCoreProps = {
  value?: DateRangeValue;
  defaultValue?: DateRangeValue;
  onValueChange?: (value: DateRangeValue) => void;
  /** Earliest allowed date, ISO. Earlier days are disabled in the calendar. */
  min?: string;
  /** Latest allowed date, ISO. */
  max?: string;
  /**
   * Marks a date as unavailable. It is disabled in the calendar, and a range with an unavailable
   * day in the middle cannot be picked there. A preset is disabled when an end is outside the limits
   * or an unavailable day falls inside it (every day is checked, up to 3660 days).
   */
  isDateDisabled?: (iso: string) => boolean;
  /** BCP 47 locale. Defaults to the runtime locale after hydration and `en-US` while server rendering. */
  locale?: string;
  /** IANA time zone used to compute today. Defaults to the runtime's. */
  timeZone?: string;
  /** ISO date to use as today, for tests and previews. */
  today?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Name of the hidden input that submits the start date. The visible text inputs have no name. */
  startName?: string;
  /** Name of the hidden input that submits the end date. */
  endName?: string;
  form?: string;
  /** Text direction of the calendar. Defaults to the direction of the page. */
  dir?: 'ltr' | 'rtl';
  labels?: Partial<DateRangePickerLabels>;
  /** Called with the typed text when it is not a date and the previous value is restored. */
  onTextReject?: (text: string, reason: DateRangeTextRejectReason, field: DateRangeField) => void;
};

/** The calendar props that are the same on every base. The picker owns everything else. */
export type DateRangePickerCalendarProps = {
  captionLayout?: 'label' | 'dropdown';
  /** Months shown. Defaults to 2 from the `md` breakpoint and 1 below it. */
  numberOfMonths?: number;
  showWeekNumber?: boolean;
  className?: string;
};

/** The state `useDateRangePicker` returns to custom parts and to the app. */
export type DateRangePickerState = {
  /** The committed range. It can hold one end, or an end before the start (see `invalidReason`). */
  value: DateRangeValue;
  /** Sets the range. Anything that is not a valid ISO date becomes `null`. */
  setValue: (value: DateRangeValue) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The text of the start and end inputs. */
  startText: string;
  endText: string;
  locale: string;
  weekStartsOn: WeekStart;
  /** Today's ISO date, read when called. */
  today: () => string;
  min: string | undefined;
  max: string | undefined;
  /** True when the date is outside `min` and `max` or `isDateDisabled` rejects it. */
  isDisabled: (iso: string) => boolean;
  /** Formats an ISO date as input text in the locale. */
  format: (iso: string | null) => string;
  /** An example date in the locale format, such as `12/31/2026`. */
  formatExample: string;
  /** Why the current range is not allowed, or `null`. */
  invalidReason: DateRangeInvalidReason | null;
  /**
   * The start the user has clicked in the calendar while the end is still to be chosen, or `null`.
   * It is dropped when the calendar closes. React Aria reports its own anchor.
   */
  draft: string | null;
  disabled: boolean;
  readOnly: boolean;
};

export type DateRangePickerContextValue = DateRangePickerState & {
  required: boolean;
  startName?: string;
  endName?: string;
  form?: string;
  dir?: 'ltr' | 'rtl';
  labels: DateRangePickerLabels;
  hintId: string;
  /** True unless the app described the format itself, so the hidden hint does not repeat it. */
  includeFormatInHint: boolean;
  startHiddenRef: RefObject<HTMLInputElement | null>;
  endHiddenRef: RefObject<HTMLInputElement | null>;
  defaultPresets: DateRangePreset[];
  /** What each input needs to behave like a typed date. */
  inputs: Record<DateRangeField, DateTextInputBinding>;
  triggerRef: RefObject<HTMLElement | null>;
  announce: (message: string) => void;
  /** True when only `isDateDisabled` rejects the date, not `min` and `max`. */
  isUnavailable: (iso: string) => boolean;
  /** The `isDateDisabled` the app passed, or `undefined`. Its identity tells the calendar to check again. */
  unavailableRule: ((iso: string) => boolean) | undefined;
  /** Changes whenever the root drops an unfinished click on its own. */
  draftEpoch: number;
  /** Called by the calendar when the end is chosen. Sets the range, announces it and closes. */
  selectRange: (start: string, end: string) => void;
  /** Called by a preset. Always announces, because the calendar does not. */
  selectPreset: (range: DateRangeIso) => void;
  /** Called by the calendar after the first click of a new range. */
  setDraft: (start: string | null, announce?: boolean) => void;
  /** Drops the draft without announcing. Stable, so a calendar can call it when it unmounts. */
  clearDraft: () => void;
};

const DateRangePickerContext = createContext<DateRangePickerContextValue | null>(null);

export function DateRangePickerContextProvider({
  value,
  children,
}: {
  value: DateRangePickerContextValue;
  children: ReactNode;
}) {
  return (
    <DateRangePickerContext.Provider value={value}>{children}</DateRangePickerContext.Provider>
  );
}

export function useDateRangePickerContext(): DateRangePickerContextValue {
  const context = useContext(DateRangePickerContext);
  if (!context) throw new Error('DateRangePicker parts must be rendered inside <DateRangePicker>.');
  return context;
}

/** The state and actions of the closest `DateRangePicker`. */
export function useDateRangePicker(): DateRangePickerState {
  const {
    value,
    setValue,
    clear,
    open,
    setOpen,
    startText,
    endText,
    locale,
    weekStartsOn,
    today,
    min,
    max,
    isDisabled,
    format,
    formatExample,
    invalidReason,
    draft,
    disabled,
    readOnly,
  } = useDateRangePickerContext();
  return {
    value,
    setValue,
    clear,
    open,
    setOpen,
    startText,
    endText,
    locale,
    weekStartsOn,
    today,
    min,
    max,
    isDisabled,
    format,
    formatExample,
    invalidReason,
    draft,
    disabled,
    readOnly,
  };
}

/** The inputs that submit the ISO dates. They are outside the group and have the same `form`. */
export function DateRangePickerHiddenInputs() {
  const { startName, endName, form, value, disabled, startHiddenRef, endHiddenRef } =
    useDateRangePickerContext();
  return (
    <>
      {startName && (
        <input
          ref={startHiddenRef}
          type="hidden"
          data-slot="date-range-picker-hidden-input"
          name={startName}
          form={form}
          value={value.start ?? ''}
          disabled={disabled}
        />
      )}
      {endName && (
        <input
          ref={endHiddenRef}
          type="hidden"
          data-slot="date-range-picker-hidden-input"
          name={endName}
          form={form}
          value={value.end ?? ''}
          disabled={disabled}
        />
      )}
    </>
  );
}

/** The hidden description of the inputs: the format example and the keyboard shortcut. */
export function DateRangePickerHint() {
  const { hintId, labels, formatExample, includeFormatInHint } = useDateRangePickerContext();
  return (
    <span id={hintId} data-slot="date-range-picker-hint" className="sr-only">
      {labels.hint(formatExample, includeFormatInHint)}
    </span>
  );
}

/** The hidden form inputs, the format hint and the live region every root renders after its parts. */
export function DateRangePickerSupport({ announcement }: { announcement: DatePickerAnnouncement }) {
  return (
    <>
      <DateRangePickerHiddenInputs />
      <DateRangePickerHint />
      <DatePickerLiveRegion announcement={announcement} />
    </>
  );
}

export type DateRangePickerCoreOptions = {
  /** Locale to use when the app passes none, for example the one an `I18nProvider` provides. */
  fallbackLocale?: string;
  /** False when the calendar announces the chosen range itself (React Aria). Presets always announce. */
  announceCalendarSelection?: boolean;
};

const EMPTY_RANGE: DateRangeValue = { start: null, end: null };

const normalizeRange = (range: Partial<DateRangeValue> | null | undefined): DateRangeValue => ({
  start: normalizeIso(range?.start),
  end: normalizeIso(range?.end),
});

/** The committed range, controlled or not. Anything that is not a valid ISO date is `null`. */
function useDateRangeValue(
  { value: valueProp, defaultValue, onValueChange }: DateRangePickerCoreProps,
  startHiddenRef: RefObject<HTMLInputElement | null>,
  endHiddenRef: RefObject<HTMLInputElement | null>
) {
  const [internal, setInternal] = useState<DateRangeValue>(() =>
    normalizeRange(defaultValue ?? EMPTY_RANGE)
  );
  const controlled = valueProp !== undefined;
  const source = controlled ? normalizeRange(valueProp) : internal;
  const { start, end } = source;
  const value = useMemo<DateRangeValue>(() => ({ start, end }), [start, end]);
  const valueRef = useRef(value);
  const onValueChangeRef = useRef(onValueChange);
  // What the user proposed to a controlled parent and the parent has not applied. Typing and blur
  // propose the same range, so a proposal is sent once, until the edit ends or the prop changes.
  const proposedRef = useRef<DateRangeValue | null>(null);
  const previousValueRef = useRef(value);
  // Bumped after a controlled change, so a parent that keeps the old range takes the picker back to it.
  const [, setRevision] = useState(0);
  useIsomorphicLayoutEffect(() => {
    if (previousValueRef.current !== value) proposedRef.current = null;
    previousValueRef.current = value;
    valueRef.current = value;
    onValueChangeRef.current = onValueChange;
    if (startHiddenRef.current) startHiddenRef.current.value = value.start ?? '';
    if (endHiddenRef.current) endHiddenRef.current.value = value.end ?? '';
  });
  const setValue = useCallback(
    (next: DateRangeValue) => {
      const normalized = normalizeRange(next);
      const current = valueRef.current;
      if (normalized.start === current.start && normalized.end === current.end) return;
      const proposed = proposedRef.current;
      if (
        controlled &&
        proposed &&
        proposed.start === normalized.start &&
        proposed.end === normalized.end
      ) {
        return;
      }
      valueRef.current = normalized;
      // The hidden inputs are current before the browser submits a form on Enter.
      if (startHiddenRef.current) startHiddenRef.current.value = normalized.start ?? '';
      if (endHiddenRef.current) endHiddenRef.current.value = normalized.end ?? '';
      if (!controlled) setInternal(normalized);
      else proposedRef.current = normalized;
      onValueChangeRef.current?.(normalized);
      if (controlled) setRevision((count) => count + 1);
    },
    [controlled, startHiddenRef, endHiddenRef]
  );
  /** Ends an edit: the next proposal of the same range is a new one. */
  const settle = useCallback(() => {
    proposedRef.current = null;
  }, []);
  const setStart = useCallback(
    (start: string | null) => setValue({ start, end: valueRef.current.end }),
    [setValue]
  );
  const setEnd = useCallback(
    (end: string | null) => setValue({ start: valueRef.current.start, end }),
    [setValue]
  );
  return { value, valueRef, setValue, setStart, setEnd, settle };
}

/** The reason a range is not allowed, or `null`. Ends are checked before their order. */
function getInvalidReason(
  { start, end }: DateRangeValue,
  isOutOfRange: (iso: string) => boolean,
  isUnavailable: (iso: string) => boolean
): DateRangeInvalidReason | null {
  const ends = [start, end].filter((iso): iso is string => iso !== null);
  if (ends.some(isOutOfRange)) return 'out-of-range';
  if (ends.some(isUnavailable)) return 'unavailable';
  if (start && end && compareIso(start, end) > 0) return 'order';
  return null;
}

/** Two months from the `md` breakpoint and one below it, unless the app asks for a number. */
export function useDateRangeMonths(numberOfMonths?: number) {
  const wide = useMediaQuery('(min-width: 768px)');
  return numberOfMonths ?? (wide ? 2 : 1);
}

/** State and helpers shared by every base: the range, both texts, the open state and the live region. */
export function useDateRangePickerCore(
  props: DateRangePickerCoreProps,
  { fallbackLocale, announceCalendarSelection = true }: DateRangePickerCoreOptions = {}
): { context: DateRangePickerContextValue; announcement: DatePickerAnnouncement } {
  const {
    locale: localeProp,
    defaultValue,
    disabled = false,
    readOnly = false,
    required = false,
    startName,
    endName,
    form,
    dir,
    labels: labelsProp,
    onTextReject,
  } = props;
  const runtimeLocale = useDefaultLocale();
  const locale = localeProp ?? fallbackLocale ?? runtimeLocale;
  const weekStartsOn = useMemo(() => getWeekStartsOn(locale), [locale]);
  const labels = useMemo<DateRangePickerLabels>(
    () => ({ ...DEFAULT_DATE_RANGE_PICKER_LABELS, ...labelsProp }),
    [labelsProp]
  );
  const formatExample = useMemo(() => formatExampleText(locale), [locale]);
  const defaultPresets = useMemo(() => getDefaultDateRangePresets(labels), [labels]);

  const startHiddenRef = useRef<HTMLInputElement | null>(null);
  const endHiddenRef = useRef<HTMLInputElement | null>(null);
  const startInputRef = useRef<HTMLInputElement | null>(null);
  const endInputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const setStartNode = useCallback((node: HTMLInputElement | null) => {
    startInputRef.current = node;
  }, []);
  const setEndNode = useCallback((node: HTMLInputElement | null) => {
    endInputRef.current = node;
  }, []);
  const generatedId = useId();
  const [externalDescriptions, setExternalDescriptions] = useState({ start: false, end: false });
  const registerStart = useCallback(
    (has: boolean) => setExternalDescriptions((current) => ({ ...current, start: has })),
    []
  );
  const registerEnd = useCallback(
    (has: boolean) => setExternalDescriptions((current) => ({ ...current, end: has })),
    []
  );

  const { value, valueRef, setValue, setStart, setEnd, settle } = useDateRangeValue(
    props,
    startHiddenRef,
    endHiddenRef
  );
  const { open, setOpen } = useDatePickerOpen(props);
  const { announcement, announce } = useAnnouncement();
  const limits = useDatePickerLimits(props);
  const { min, max, isOutOfRange, isUnavailable } = limits;
  // Each text only reads the current end of the committed range, so a getter keeps it always fresh.
  const endpointRefs = useMemo(
    () => ({
      start: {
        get current() {
          return valueRef.current.start;
        },
      } as RefObject<string | null>,
      end: {
        get current() {
          return valueRef.current.end;
        },
      } as RefObject<string | null>,
    }),
    [valueRef]
  );
  const startText = useDatePickerText({
    value: value.start,
    valueRef: endpointRefs.start,
    setValue: setStart,
    locale,
    labels,
    announce,
    onTextReject: onTextReject && ((text, reason) => onTextReject(text, reason, 'start')),
    onSettle: settle,
  });
  const endText = useDatePickerText({
    value: value.end,
    valueRef: endpointRefs.end,
    setValue: setEnd,
    locale,
    labels,
    announce,
    onTextReject: onTextReject && ((text, reason) => onTextReject(text, reason, 'end')),
    onSettle: settle,
  });
  const { updateText: updateStartText, resync: resyncStart } = startText;
  const { updateText: updateEndText, resync: resyncEnd } = endText;
  const format = startText.format;

  const [draft, setDraftState] = useState<string | null>(null);
  // Counts the times the root dropped an unfinished click on its own (clear, reset, a chosen range),
  // so a calendar that keeps the click itself, like React Aria's, can drop it too.
  const [draftEpoch, setDraftEpoch] = useState(0);
  const clearDraft = useCallback(() => setDraftState(null), []);
  const resetDraft = useCallback(() => {
    setDraftState(null);
    setDraftEpoch((count) => count + 1);
  }, []);
  const invalidReason = getInvalidReason(value, isOutOfRange, isUnavailable);

  const clear = useCallback(() => {
    updateStartText('');
    updateEndText('');
    settle();
    setValue(EMPTY_RANGE);
    // A parent that declines the change keeps its range, and both texts follow it.
    resyncStart();
    resyncEnd();
    resetDraft();
    announce(labels.cleared);
    startInputRef.current?.focus();
  }, [
    updateStartText,
    updateEndText,
    settle,
    setValue,
    resyncStart,
    resyncEnd,
    resetDraft,
    announce,
    labels,
  ]);

  const choose = useCallback(
    (start: string, end: string, shouldAnnounce: boolean) => {
      updateStartText(formatIsoText(start, locale));
      updateEndText(formatIsoText(end, locale));
      settle();
      setValue({ start, end });
      resyncStart();
      resyncEnd();
      resetDraft();
      if (shouldAnnounce) {
        announce(labels.selectedRange(formatIsoLong(start, locale), formatIsoLong(end, locale)));
      }
      setOpen(false);
    },
    [
      announce,
      labels,
      locale,
      setOpen,
      setValue,
      settle,
      resyncStart,
      resyncEnd,
      resetDraft,
      updateStartText,
      updateEndText,
    ]
  );
  const selectRange = useCallback(
    (start: string, end: string) => choose(start, end, announceCalendarSelection),
    [choose, announceCalendarSelection]
  );
  const selectPreset = useCallback(
    ({ start, end }: DateRangeIso) => choose(start, end, true),
    [choose]
  );
  const setDraft = useCallback(
    (start: string | null, shouldAnnounce = false) => {
      setDraftState(start);
      if (start && shouldAnnounce) announce(labels.draftStart(formatIsoLong(start, locale)));
    },
    [announce, labels, locale]
  );

  useFormReset(
    startInputRef,
    () => {
      const initial = normalizeRange(defaultValue ?? EMPTY_RANGE);
      updateStartText(format(initial.start));
      updateEndText(format(initial.end));
      resetDraft();
      settle();
      setValue(initial);
      resyncStart();
      resyncEnd();
    },
    form
  );

  const hintId = `${generatedId}-hint`;
  const common = {
    locale,
    formatExample,
    disabled,
    readOnly,
    required,
    hintId,
    form,
    triggerRef,
    setOpen,
  };

  const context: DateRangePickerContextValue = {
    value,
    setValue,
    clear,
    open,
    setOpen,
    startText: startText.text,
    endText: endText.text,
    locale,
    weekStartsOn,
    today: limits.today,
    min,
    max,
    isDisabled: limits.isDisabled,
    format,
    formatExample,
    invalidReason,
    draft,
    disabled,
    readOnly,
    required,
    startName,
    endName,
    form,
    dir,
    labels,
    hintId,
    includeFormatInHint: !(externalDescriptions.start || externalDescriptions.end),
    startHiddenRef,
    endHiddenRef,
    defaultPresets,
    inputs: {
      start: {
        ...common,
        text: startText.text,
        inputId: `${generatedId}-start`,
        updateText: startText.updateText,
        commitText: startText.commitText,
        setValue: setStart,
        setFocused: startText.setFocused,
        setInputNode: setStartNode,
        registerExternalDescription: registerStart,
      },
      end: {
        ...common,
        text: endText.text,
        inputId: `${generatedId}-end`,
        updateText: endText.updateText,
        commitText: endText.commitText,
        setValue: setEnd,
        setFocused: endText.setFocused,
        setInputNode: setEndNode,
        registerExternalDescription: registerEnd,
      },
    },
    triggerRef,
    announce,
    isUnavailable,
    unavailableRule: props.isDateDisabled,
    draftEpoch,
    selectRange,
    selectPreset,
    setDraft,
    clearDraft,
  };
  return { context, announcement };
}

/** The props of the start or end text input of every base. */
export function useDateRangeInputProps(field: DateRangeField, handlers: DatePickerInputHandlers) {
  const { inputs } = useDateRangePickerContext();
  return useDateTextInputProps(inputs[field], handlers);
}

/** Whether a preset range can be picked: its ends are allowed and, with an unavailable-date rule, so is every day. */
function isPresetRangeAllowed(
  { start, end }: DateRangeIso,
  isDisabled: (iso: string) => boolean,
  rule: ((iso: string) => boolean) | undefined
) {
  if (!isIso(start) || !isIso(end) || compareIso(start, end) > 0) return false;
  if (isDisabled(start) || isDisabled(end)) return false;
  // Without a rule the days between the ends are inside `min` and `max` already.
  if (!rule) return true;
  // A range longer than the cap is refused before the rule runs on any of its days.
  if (countRangeDays(start, end) > MAX_PRESET_DAYS) return false;
  return !rangeHasUnavailableDay(start, end, rule);
}

/**
 * What a preset button needs: its label, whether it is allowed and what a click does. A preset is
 * disabled when an end is outside the limits or unavailable, or when an unavailable day falls inside
 * it, because the calendar cannot pick such a range either. The days are checked again only when the
 * preset's ends, the limits or the `isDateDisabled` function change.
 */
export function useDateRangePreset(preset: DateRangePreset) {
  const context = useDateRangePickerContext();
  const { today, locale, weekStartsOn, isDisabled, unavailableRule, selectPreset } = context;
  const [todayAtOpen] = useState(today);
  const range = preset.value({ today: todayAtOpen, locale, weekStartsOn });
  const { start, end } = range;
  const rangeAllowed = useMemo(
    () => isPresetRangeAllowed({ start, end }, isDisabled, unavailableRule),
    [start, end, isDisabled, unavailableRule]
  );
  const disabled = context.disabled || context.readOnly || !rangeAllowed;
  return {
    label: preset.label,
    disabled,
    select() {
      const fresh = preset.value({ today: today(), locale, weekStartsOn });
      if (isPresetRangeAllowed(fresh, isDisabled, unavailableRule)) selectPreset(fresh);
    },
  };
}

/** The separator between the two inputs. Decorative, so it is hidden from assistive technology. */
export function DateRangePickerSeparator({
  className,
  children = '–',
  ...props
}: Omit<ComponentProps<'span'>, 'aria-hidden'>) {
  return (
    <span
      data-slot="date-range-picker-separator"
      aria-hidden="true"
      className={cn('shrink-0 text-sm text-muted-foreground select-none', className)}
      {...props}
    >
      {children}
    </span>
  );
}
