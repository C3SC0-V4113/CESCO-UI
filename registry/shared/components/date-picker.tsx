'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CompositionEvent,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

import { useDefaultLocale } from '../hooks/use-default-locale';
import { useHydrated } from '../hooks/use-hydrated';
import {
  formatExampleText,
  formatIsoLong,
  formatIsoText,
  getWeekStartsOn,
  parseDateText,
} from '../lib/date-intl';
import { compareIso, isIso, normalizeIso, todayIso, type WeekStart } from '../lib/date-iso';
import { DEFAULT_DATE_PICKER_LABELS, type DatePickerLabels } from '../lib/date-picker-labels';
import { assignRef, mergeIds } from '../lib/date-picker-utils';
import { getDefaultDatePresets, type DatePreset } from '../lib/date-presets';

export const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Why the committed value is not allowed. The field keeps the value and lets the schema report it. */
export type DateInvalidReason = 'out-of-range' | 'unavailable';

/** Why typed text was not committed. Only text that is not a date is rejected. */
export type DateTextRejectReason = 'unparseable';

/** Props shared by every base's `DatePicker` root. The value is an ISO `YYYY-MM-DD` string or `null`. */
export type DatePickerCoreProps = {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Earliest allowed date, ISO. Earlier days are disabled in the calendar. */
  min?: string;
  /** Latest allowed date, ISO. */
  max?: string;
  /** Marks a date as unavailable. It is disabled in the calendar and in the presets. */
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
  /** Name of the hidden input that submits the ISO value. The visible text input has no name. */
  name?: string;
  form?: string;
  /** Text direction of the calendar. Defaults to the direction of the page. */
  dir?: 'ltr' | 'rtl';
  labels?: Partial<DatePickerLabels>;
  /** Called with the typed text when it is not a date and the previous value is restored. */
  onTextReject?: (text: string, reason: DateTextRejectReason) => void;
};

/** The calendar props that are the same on every base. The picker owns everything else. */
export type DatePickerCalendarProps = {
  captionLayout?: 'label' | 'dropdown';
  numberOfMonths?: number;
  showWeekNumber?: boolean;
  className?: string;
};

export type DatePickerAnnouncement = { text: string; count: number };

/** The state `useDatePicker` returns to custom parts and to the app. */
export type DatePickerState = {
  /** The ISO date or `null`. */
  value: string | null;
  /** Sets the value. Anything that is not a valid ISO date becomes `null`. */
  setValue: (value: string | null) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The text of the input. */
  text: string;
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
  /** Why the current value is not allowed, or `null`. */
  invalidReason: DateInvalidReason | null;
  disabled: boolean;
  readOnly: boolean;
};

export type DatePickerContextValue = DatePickerState & {
  required: boolean;
  name?: string;
  form?: string;
  dir?: 'ltr' | 'rtl';
  labels: DatePickerLabels;
  /** The input's id: the one passed to `DatePickerInput`, or a generated one. */
  inputId: string;
  hintId: string;
  defaultPresets: DatePreset[];
  inputRef: RefObject<HTMLInputElement | null>;
  setInputNode: (node: HTMLInputElement | null) => void;
  triggerRef: RefObject<HTMLElement | null>;
  hiddenInputRef: RefObject<HTMLInputElement | null>;
  announce: (message: string) => void;
  /** True when only `isDateDisabled` rejects the date, not `min` and `max`. */
  isUnavailable: (iso: string) => boolean;
  /** Called by the calendar when a day is chosen. Sets the value, announces it and closes. */
  selectDate: (iso: string) => void;
  /** Called by a preset. Always announces, because the calendar does not. */
  selectPreset: (iso: string) => void;
  setFocused: (focused: boolean) => void;
  commitText: () => void;
  updateText: (text: string) => void;
  /** Tells the root whether the app described the input itself (so the hint drops the format). */
  registerExternalDescription: (hasDescription: boolean) => void;
  includeFormatInHint: boolean;
  onTextReject?: (text: string, reason: DateTextRejectReason) => void;
};

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

export function DatePickerContextProvider({
  value,
  children,
}: {
  value: DatePickerContextValue;
  children: ReactNode;
}) {
  return <DatePickerContext.Provider value={value}>{children}</DatePickerContext.Provider>;
}

export function useDatePickerContext(): DatePickerContextValue {
  const context = useContext(DatePickerContext);
  if (!context) throw new Error('DatePicker parts must be rendered inside <DatePicker>.');
  return context;
}

/** The state and actions of the closest `DatePicker`. */
export function useDatePicker(): DatePickerState {
  const {
    value,
    setValue,
    clear,
    open,
    setOpen,
    text,
    locale,
    weekStartsOn,
    today,
    min,
    max,
    isDisabled,
    format,
    formatExample,
    invalidReason,
    disabled,
    readOnly,
  } = useDatePickerContext();
  return {
    value,
    setValue,
    clear,
    open,
    setOpen,
    text,
    locale,
    weekStartsOn,
    today,
    min,
    max,
    isDisabled,
    format,
    formatExample,
    invalidReason,
    disabled,
    readOnly,
  };
}

/** Visually hidden polite live region. */
export function DatePickerLiveRegion({ announcement }: { announcement: DatePickerAnnouncement }) {
  return (
    <span
      data-slot="date-picker-live-region"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement.text ? `${announcement.text}${announcement.count % 2 ? '​' : ''}` : ''}
    </span>
  );
}

/** The hidden description of the input: the format example and the keyboard shortcut. */
export function DatePickerHint() {
  const { hintId, labels, formatExample, includeFormatInHint } = useDatePickerContext();
  return (
    <span id={hintId} data-slot="date-picker-hint" className="sr-only">
      {labels.hint(formatExample, includeFormatInHint)}
    </span>
  );
}

/** The input that submits the ISO value. It is outside the group and has the same `form`. */
export function DatePickerHiddenInput() {
  const { name, form, value, disabled, hiddenInputRef } = useDatePickerContext();
  if (!name) return null;
  return (
    <input
      ref={hiddenInputRef}
      type="hidden"
      data-slot="date-picker-hidden-input"
      name={name}
      form={form}
      value={value ?? ''}
      disabled={disabled}
    />
  );
}

/** The hidden form input, the format hint and the live region every root renders after its parts. */
export function DatePickerSupport({ announcement }: { announcement: DatePickerAnnouncement }) {
  return (
    <>
      <DatePickerHiddenInput />
      <DatePickerHint />
      <DatePickerLiveRegion announcement={announcement} />
    </>
  );
}

/**
 * Renders its children once the client has hydrated. "Today", the presets and the focus target are
 * read from the clock, so an open picker never renders them on the server or during hydration.
 */
export function DatePickerHydrationGate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  return hydrated ? <>{children}</> : null;
}

export type DatePickerCoreOptions = {
  /** Locale to use when the app passes none, for example the one an `I18nProvider` provides. */
  fallbackLocale?: string;
  /** False when the calendar announces the chosen date itself (React Aria). Presets always announce. */
  announceCalendarSelection?: boolean;
};

/** The committed value, controlled or not. Anything that is not a valid ISO date is `null`. */
function useDatePickerValue(
  { value: valueProp, defaultValue = null, onValueChange }: DatePickerCoreProps,
  hiddenInputRef: RefObject<HTMLInputElement | null>
) {
  const [internalValue, setInternalValue] = useState<string | null>(() =>
    normalizeIso(defaultValue)
  );
  const controlled = valueProp !== undefined;
  const value = normalizeIso(controlled ? valueProp : internalValue);
  const valueRef = useRef(value);
  const onValueChangeRef = useRef(onValueChange);
  // What the user proposed to a controlled parent and the parent has not applied. Typing and blur
  // propose the same date, so a proposal is sent once, until the edit ends or the prop changes.
  const proposedRef = useRef<{ value: string | null } | null>(null);
  const previousValueRef = useRef(value);
  // Bumped after a controlled change, so a parent that keeps the old value takes the picker back to it.
  const [, setRevision] = useState(0);
  useIsomorphicLayoutEffect(() => {
    if (previousValueRef.current !== value) proposedRef.current = null;
    previousValueRef.current = value;
    valueRef.current = value;
    onValueChangeRef.current = onValueChange;
    if (hiddenInputRef.current) hiddenInputRef.current.value = value ?? '';
  });
  const setValue = useCallback(
    (next: string | null) => {
      const normalized = normalizeIso(next);
      if (normalized === valueRef.current) return;
      if (controlled && proposedRef.current && proposedRef.current.value === normalized) return;
      valueRef.current = normalized;
      // The hidden input is current before the browser submits a form on Enter.
      if (hiddenInputRef.current) hiddenInputRef.current.value = normalized ?? '';
      if (!controlled) setInternalValue(normalized);
      else proposedRef.current = { value: normalized };
      onValueChangeRef.current?.(normalized);
      if (controlled) setRevision((count) => count + 1);
    },
    [controlled, hiddenInputRef]
  );
  /** Ends an edit: the next proposal of the same date is a new one. */
  const settle = useCallback(() => {
    proposedRef.current = null;
  }, []);
  return { value, valueRef, setValue, settle };
}

export function useDatePickerOpen({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  readOnly = false,
}: Pick<DatePickerCoreProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'disabled' | 'readOnly'>) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = (openProp ?? internalOpen) && !disabled && !readOnly;
  const onOpenChangeRef = useRef(onOpenChange);
  useIsomorphicLayoutEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });
  const setOpen = useCallback(
    (next: boolean) => {
      if (next && (disabled || readOnly)) return;
      if (openProp === undefined) setInternalOpen(next);
      onOpenChangeRef.current?.(next);
    },
    [openProp, disabled, readOnly]
  );
  return { open, setOpen };
}

export function useAnnouncement() {
  const [announcement, setAnnouncement] = useState<DatePickerAnnouncement>({ text: '', count: 0 });
  const announce = useCallback((text: string) => {
    setAnnouncement((current) => ({ text, count: current.count + 1 }));
  }, []);
  return { announcement, announce };
}

/** Today and the rules that block a date. `min`, `max` and `isDateDisabled` are read when called. */
export function useDatePickerLimits({
  min: minProp,
  max: maxProp,
  isDateDisabled,
  timeZone,
  today: todayProp,
}: Pick<DatePickerCoreProps, 'min' | 'max' | 'isDateDisabled' | 'timeZone' | 'today'>) {
  const min = isIso(minProp) ? minProp : undefined;
  const max = isIso(maxProp) ? maxProp : undefined;
  const todayRef = useRef({ todayProp, timeZone });
  useIsomorphicLayoutEffect(() => {
    todayRef.current = { todayProp, timeZone };
  });
  const today = useCallback(() => {
    const current = todayRef.current;
    return isIso(current.todayProp) ? current.todayProp : todayIso(current.timeZone);
  }, []);
  // Follows the function the app passes, so what depends on it checks again when it changes. An app
  // that passes a new function on every render opts out of the caches built on this one.
  const isUnavailable = useCallback(
    (iso: string) => Boolean(isDateDisabled?.(iso)),
    [isDateDisabled]
  );
  const isOutOfRange = useCallback(
    (iso: string) =>
      Boolean((min && compareIso(iso, min) < 0) || (max && compareIso(iso, max) > 0)),
    [min, max]
  );
  const isDisabled = useCallback(
    (iso: string) => isOutOfRange(iso) || isUnavailable(iso),
    [isOutOfRange, isUnavailable]
  );
  return { min, max, today, isUnavailable, isOutOfRange, isDisabled };
}

/**
 * The text keeps typed input apart from the committed value, so half-typed dates never reach the
 * form. External value changes reach the text during render, unless the user is mid-edit and the
 * text already means the new value.
 */
export function useDatePickerText({
  value,
  valueRef,
  setValue,
  locale,
  labels,
  announce,
  onTextReject,
  onSettle,
}: {
  value: string | null;
  valueRef: RefObject<string | null>;
  setValue: (value: string | null) => void;
  /** Called when an edit ends (blur, Enter), after the value was proposed. */
  onSettle?: () => void;
  locale: string;
  labels: Pick<DatePickerLabels, 'rejectUnparseable'>;
  announce: (message: string) => void;
  onTextReject: DatePickerCoreProps['onTextReject'];
}) {
  const format = useCallback((iso: string | null) => formatIsoText(iso, locale), [locale]);
  const formatted = format(value);
  const [text, setText] = useState(formatted);
  const textRef = useRef(text);
  const [focused, setFocused] = useState(false);
  // Finishing an edit also syncs, so a parent that kept the old value of a controlled picker wins.
  const [resyncCount, setResync] = useState(0);
  const [synced, setSynced] = useState({ value, formatted, resync: resyncCount });
  if (synced.value !== value || synced.formatted !== formatted || synced.resync !== resyncCount) {
    setSynced({ value, formatted, resync: resyncCount });
    const parsed = parseDateText(text, locale);
    const editingSameValue =
      focused &&
      ((parsed.kind === 'value' && parsed.iso === value) ||
        (parsed.kind === 'empty' && value === null));
    if (!editingSameValue) setText(formatted);
  }
  const onTextRejectRef = useRef(onTextReject);
  const onSettleRef = useRef(onSettle);
  useIsomorphicLayoutEffect(() => {
    textRef.current = text;
    onTextRejectRef.current = onTextReject;
    onSettleRef.current = onSettle;
  });
  /** Takes the text back to the value the picker holds, after an action a parent may have declined. */
  const resync = useCallback(() => setResync((count) => count + 1), []);
  const updateText = useCallback((next: string) => {
    textRef.current = next;
    setText(next);
  }, []);

  const commitText = useCallback(() => {
    setResync((count) => count + 1);
    const parsed = parseDateText(textRef.current, locale);
    if (parsed.kind === 'empty') {
      updateText('');
      setValue(null);
    } else if (parsed.kind === 'value') {
      updateText(formatIsoText(parsed.iso, locale));
      setValue(parsed.iso);
    } else {
      const rejected = textRef.current;
      updateText(formatIsoText(valueRef.current, locale));
      announce(labels.rejectUnparseable(rejected.trim()));
      onTextRejectRef.current?.(rejected, 'unparseable');
    }
    onSettleRef.current?.();
  }, [locale, setValue, updateText, announce, labels, valueRef]);

  return { text, format, updateText, commitText, setFocused, resync };
}

/**
 * Calls `onReset` when the form that owns the input is reset. It listens where the form's events
 * end up, and reads the owner when the event arrives, so a `form` prop that points at another form,
 * or a form element that is replaced, is followed.
 */
export function useFormReset(inputRef: RefObject<HTMLInputElement | null>, onReset: () => void) {
  const handleReset = useEffectEvent((event: Event) => {
    const form = inputRef.current?.form;
    if (form && event.target === form) onReset();
  });
  useEffect(() => {
    const root = inputRef.current?.getRootNode() ?? document;
    root.addEventListener('reset', handleReset);
    return () => root.removeEventListener('reset', handleReset);
  }, [inputRef]);
}

/** State and helpers shared by every base: the value, the text, the open state and the live region. */
export function useDatePickerCore(
  props: DatePickerCoreProps,
  { fallbackLocale, announceCalendarSelection = true }: DatePickerCoreOptions = {}
): { context: DatePickerContextValue; announcement: DatePickerAnnouncement } {
  const {
    locale: localeProp,
    defaultValue = null,
    disabled = false,
    readOnly = false,
    required = false,
    name,
    form,
    dir,
    labels: labelsProp,
    onTextReject,
  } = props;
  const runtimeLocale = useDefaultLocale();
  const locale = localeProp ?? fallbackLocale ?? runtimeLocale;
  const weekStartsOn = useMemo(() => getWeekStartsOn(locale), [locale]);
  const labels = useMemo<DatePickerLabels>(
    () => ({ ...DEFAULT_DATE_PICKER_LABELS, ...labelsProp }),
    [labelsProp]
  );
  const formatExample = useMemo(() => formatExampleText(locale), [locale]);
  const defaultPresets = useMemo(() => getDefaultDatePresets(labels), [labels]);

  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const setInputNode = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node;
  }, []);
  const generatedId = useId();
  const [externalDescription, setExternalDescription] = useState(false);

  const { value, valueRef, setValue, settle } = useDatePickerValue(props, hiddenInputRef);
  const { open, setOpen } = useDatePickerOpen(props);
  const { announcement, announce } = useAnnouncement();
  const limits = useDatePickerLimits(props);
  const { min, max, isOutOfRange, isUnavailable } = limits;
  const { text, format, updateText, commitText, setFocused, resync } = useDatePickerText({
    value,
    valueRef,
    setValue,
    locale,
    labels,
    announce,
    onTextReject,
    onSettle: settle,
  });

  const invalidReason: DateInvalidReason | null = !value
    ? null
    : isOutOfRange(value)
      ? 'out-of-range'
      : isUnavailable(value)
        ? 'unavailable'
        : null;

  const clear = useCallback(() => {
    updateText('');
    settle();
    setValue(null);
    resync();
    announce(labels.cleared);
    inputRef.current?.focus();
  }, [updateText, setValue, settle, resync, announce, labels]);

  const choose = useCallback(
    (iso: string, shouldAnnounce: boolean) => {
      updateText(formatIsoText(iso, locale));
      settle();
      setValue(iso);
      // A parent that declines the date keeps its own, and the text follows it.
      resync();
      if (shouldAnnounce) announce(labels.selectedDate(formatIsoLong(iso, locale)));
      setOpen(false);
    },
    [announce, labels, locale, setOpen, setValue, settle, resync, updateText]
  );
  const selectDate = useCallback(
    (iso: string) => choose(iso, announceCalendarSelection),
    [choose, announceCalendarSelection]
  );
  const selectPreset = useCallback((iso: string) => choose(iso, true), [choose]);

  useFormReset(inputRef, () => {
    updateText(format(normalizeIso(defaultValue)));
    settle();
    setValue(normalizeIso(defaultValue));
    resync();
  });

  const context: DatePickerContextValue = {
    value,
    setValue,
    clear,
    open,
    setOpen,
    text,
    locale,
    weekStartsOn,
    today: limits.today,
    min,
    max,
    isDisabled: limits.isDisabled,
    format,
    formatExample,
    invalidReason,
    disabled,
    readOnly,
    required,
    name,
    form,
    dir,
    labels,
    inputId: generatedId,
    hintId: `${generatedId}-hint`,
    defaultPresets,
    inputRef,
    setInputNode,
    triggerRef,
    hiddenInputRef,
    announce,
    isUnavailable,
    selectDate,
    selectPreset,
    setFocused,
    commitText,
    updateText,
    registerExternalDescription: setExternalDescription,
    includeFormatInHint: !externalDescription,
    onTextReject,
  };
  return { context, announcement };
}

/** Props the input part accepts on top of the native input attributes. */
export type DatePickerInputHandlers = {
  id?: string;
  ref?: Ref<HTMLInputElement>;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  'aria-describedby'?: string;
};

/** What a typed-date input needs from its picker. The single picker passes its context, the range picker one per endpoint. */
export type DateTextInputBinding = {
  text: string;
  locale: string;
  formatExample: string;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  inputId: string;
  hintId: string;
  /** The id of the form the picker belongs to, when it is not inside one. */
  form?: string;
  updateText: (text: string) => void;
  commitText: () => void;
  /** Sets the committed ISO date of this input, or `null`. */
  setValue: (value: string | null) => void;
  setFocused: (focused: boolean) => void;
  setInputNode: (node: HTMLInputElement | null) => void;
  registerExternalDescription: (hasDescription: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
  setOpen: (open: boolean) => void;
};

/**
 * The props of a text input of every base: the text, the commit on blur and Enter, autofill,
 * the Alt+ArrowDown shortcut and the ARIA attributes. Spread them on the input, then the app's props.
 */
export function useDateTextInputProps(
  context: DateTextInputBinding,
  {
    id,
    ref,
    onBlur,
    onFocus,
    onChange,
    onKeyDown,
    placeholder,
    'aria-describedby': ariaDescribedBy,
  }: DatePickerInputHandlers
) {
  const { registerExternalDescription } = context;
  const hasDescription = Boolean(ariaDescribedBy?.trim());
  useEffect(() => {
    registerExternalDescription(hasDescription);
    return () => registerExternalDescription(false);
  }, [hasDescription, registerExternalDescription]);
  const composingRef = useRef(false);

  const setRefs = (node: HTMLInputElement | null) => {
    context.setInputNode(node);
    assignRef(ref, node);
  };

  // A complete date, or an empty field, reaches the form as it is typed, like number-field. The
  // text stays as typed until blur. Half-typed text and unreadable text leave the value alone, so
  // the form never moves under the pointer when blur commits.
  const emitTypedDate = (text: string) => {
    const parsed = parseDateText(text, context.locale);
    if (parsed.kind === 'value') context.setValue(parsed.iso);
    else if (parsed.kind === 'empty') context.setValue(null);
  };

  return {
    ref: setRefs,
    id: id ?? context.inputId,
    type: 'text' as const,
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    autoCorrect: 'off',
    spellCheck: false,
    dir: 'ltr' as const,
    value: context.text,
    placeholder: placeholder ?? context.formatExample,
    // The form owner of the input is the one of the hidden inputs, so Enter submits it and Reset reaches it.
    form: context.form,
    disabled: context.disabled,
    readOnly: context.readOnly,
    'aria-required': context.required || undefined,
    'aria-keyshortcuts': 'Alt+ArrowDown',
    'aria-describedby': mergeIds(ariaDescribedBy, context.hintId),
    onChange(event: ChangeEvent<HTMLInputElement>) {
      onChange?.(event);
      if (event.defaultPrevented || context.readOnly) return;
      const text = event.currentTarget.value;
      context.updateText(text);
      // Browser autofill changes the value while the input is not focused, so it commits at once.
      if (!composingRef.current && document.activeElement !== event.currentTarget) {
        context.commitText();
        return;
      }
      if (composingRef.current) return;
      emitTypedDate(text);
    },
    onCompositionStart() {
      composingRef.current = true;
    },
    onCompositionEnd(event: CompositionEvent<HTMLInputElement>) {
      composingRef.current = false;
      // Chromium fires the last `input` before `compositionend`, so that text was skipped above.
      emitTypedDate(event.currentTarget.value);
    },
    onFocus(event: FocusEvent<HTMLInputElement>) {
      context.setFocused(true);
      onFocus?.(event);
    },
    onBlur(event: FocusEvent<HTMLInputElement>) {
      context.setFocused(false);
      if (!context.readOnly) context.commitText();
      onBlur?.(event);
    },
    onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      onKeyDown?.(event);
      if (event.defaultPrevented || context.disabled || event.nativeEvent.isComposing) return;
      if (event.key === 'Enter' && !context.readOnly) {
        // Commit before the browser submits the form, then let Enter continue.
        context.commitText();
      } else if (event.key === 'ArrowDown' && event.altKey) {
        event.preventDefault();
        // The trigger gets focus first, so Escape or a chosen day returns there on every base.
        context.triggerRef.current?.focus();
        context.setOpen(true);
      }
    },
  };
}

/** The props of the text input of the single picker. */
export function useDatePickerInputProps(handlers: DatePickerInputHandlers) {
  return useDateTextInputProps(useDatePickerContext(), handlers);
}

/** What a preset button needs: its label, whether it is allowed and what a click does. */
export function useDatePreset(preset: DatePreset) {
  const context = useDatePickerContext();
  const { today, locale, weekStartsOn, isDisabled, selectPreset } = context;
  const [todayAtOpen] = useState(today);
  const iso = preset.value({ today: todayAtOpen, locale, weekStartsOn });
  const disabled = context.disabled || context.readOnly || !isIso(iso) || isDisabled(iso);
  return {
    label: preset.label,
    disabled,
    select() {
      const fresh = preset.value({ today: today(), locale, weekStartsOn });
      if (isIso(fresh) && !isDisabled(fresh)) selectPreset(fresh);
    },
  };
}
