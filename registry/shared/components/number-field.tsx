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
  useSyncExternalStore,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { interpretPaste, resolveCommit, stepValue } from '../lib/number-field-utils';
import {
  formatNumber,
  getNumberFormatInfo,
  parseNumberText,
  withResolvedFractionDigits,
  type NumberFormatInfo,
} from '../lib/number-format';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const DEFAULT_SSR_LOCALE = 'en-US';
const LARGE_STEP_MULTIPLIER = 10;

/** Props shared by every base's `NumberField` root. The value is `number | null`, never `NaN`. */
export type NumberFieldCoreProps = {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Step granularity. Omitted means "any": arrows move by 1 (0.01 for percent) and never snap. */
  step?: number;
  /** BCP 47 locale. Defaults to the runtime locale after hydration and `en-US` while server rendering. */
  locale?: string;
  formatOptions?: Intl.NumberFormatOptions;
  /** Clamp the value to `min` and `max` when the field commits. */
  clampOnBlur?: boolean;
  /** Let the mouse wheel step the value while the input is focused. */
  allowWheel?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  /** Announced when pasted text cannot be read as a number in the field locale. */
  pasteErrorMessage?: string;
  /** Called with the pasted text when it cannot be read, so the app can show visible feedback. */
  onPasteReject?: (text: string) => void;
  /** Accessible role description of the input. */
  roleDescription?: string;
};

export type NumberFieldContextValue = {
  locale: string;
  info: NumberFormatInfo;
  /** Format options with explicit fraction digits, passed to the base primitive. */
  formatOptions: Intl.NumberFormatOptions;
  min?: number;
  max?: number;
  step?: number;
  stepAmount: number;
  clampOnBlur: boolean;
  allowNegative: boolean;
  allowWheel: boolean;
  value: number | null;
  setValue: (value: number | null) => void;
  defaultValue: number | null;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  name?: string;
  form?: string;
  /** The input's id: the one passed to `NumberFieldInput`, or a generated one. */
  id: string;
  /**
   * The input id the steppers may point `aria-controls` at. It is `undefined` while server rendering
   * and until the input has registered, so the markup never references an id that does not exist.
   */
  controlsId: string | undefined;
  /** Registers the id a consumer gave the input (or `null` for none), so the steppers and primitive agree with it. */
  registerInputId: (id: string | null) => () => void;
  pasteErrorMessage: string;
  /** Announces the paste error message and calls `onPasteReject` with the rejected text. */
  rejectPaste: (text: string) => void;
  /** Remembers the value the field last committed, which a blur on unreadable text restores. */
  markCommitted: (value: number | null) => void;
  /** Restores the last committed value and re-reads the displayed text. */
  revertToCommitted: () => void;
  roleDescription: string;
  describedBy: string[];
  registerAddon: (id: string) => () => void;
  format: (value: number | null) => string;
  announce: (message: string) => void;
  /** Announces the formatted value, used after steps and adjusted commits. */
  announceValue: (value: number | null) => void;
  /** The input element, read by the root to listen for form resets. */
  inputRef: RefObject<HTMLInputElement | null>;
  setInputNode: (node: HTMLInputElement | null) => void;
  /** Changes whenever a primitive that caches the typed text must be remounted to re-read the value. */
  syncKey: number;
  resync: () => void;
};

const NumberFieldContext = createContext<NumberFieldContextValue | null>(null);

export function NumberFieldContextProvider({
  value,
  children,
}: {
  value: NumberFieldContextValue;
  children: ReactNode;
}) {
  return <NumberFieldContext.Provider value={value}>{children}</NumberFieldContext.Provider>;
}

export function useNumberFieldContext(): NumberFieldContextValue {
  const context = useContext(NumberFieldContext);
  if (!context) throw new Error('NumberField parts must be rendered inside <NumberField>.');
  return context;
}

function subscribeToLanguage(notify: () => void) {
  window.addEventListener('languagechange', notify);
  return () => window.removeEventListener('languagechange', notify);
}
const getClientLocale = () => navigator.language || DEFAULT_SSR_LOCALE;
const getServerLocale = () => DEFAULT_SSR_LOCALE;

/** Runtime locale after hydration, `en-US` during server rendering and hydration. */
export function useDefaultLocale(): string {
  return useSyncExternalStore(subscribeToLanguage, getClientLocale, getServerLocale);
}

type Announcement = { text: string; count: number };

/** Visually hidden polite live region used by the Base UI and Radix variants. */
export function NumberFieldLiveRegion({ announcement }: { announcement: Announcement }) {
  return (
    <span
      data-slot="number-field-live-region"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement.text ? `${announcement.text}${announcement.count % 2 ? '​' : ''}` : ''}
    </span>
  );
}

/** Calls `onReset` when the form containing the input is reset. */
export function useFormReset(inputRef: RefObject<HTMLInputElement | null>, onReset: () => void) {
  const handleReset = useEffectEvent(onReset);
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return undefined;
    form.addEventListener('reset', handleReset);
    return () => form.removeEventListener('reset', handleReset);
  }, [inputRef]);
}

/**
 * State and helpers shared by every base: controlled or uncontrolled value, locale, format
 * information, the live region and the registry of unit addons.
 */
export function useNumberFieldCore(
  props: NumberFieldCoreProps,
  fallbackLocale?: string
): { context: NumberFieldContextValue; announcement: Announcement } {
  const {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    min,
    max,
    step,
    locale: localeProp,
    formatOptions: formatOptionsProp,
    clampOnBlur = true,
    allowWheel = false,
    disabled = false,
    readOnly = false,
    required = false,
    name,
    form,
    pasteErrorMessage = "Couldn't read pasted number",
    onPasteReject,
    roleDescription = 'Number field',
  } = props;
  const runtimeLocale = useDefaultLocale();
  const locale = localeProp ?? fallbackLocale ?? runtimeLocale;
  // Keyed by content so an inline `formatOptions` object does not rebuild the formatter every render.
  const formatOptionsKey = JSON.stringify(formatOptionsProp ?? {});
  const baseOptions = useMemo(
    () => JSON.parse(formatOptionsKey) as Intl.NumberFormatOptions,
    [formatOptionsKey]
  );
  const formatOptions = useMemo(
    () => withResolvedFractionDigits(locale, baseOptions),
    [locale, baseOptions]
  );
  const info = useMemo(() => getNumberFormatInfo(locale, formatOptions), [locale, formatOptions]);

  const [internalValue, setInternalValue] = useState<number | null>(defaultValue);
  const controlled = valueProp !== undefined;
  const value = controlled ? valueProp : internalValue;
  const valueRef = useRef(value);
  useIsomorphicLayoutEffect(() => {
    valueRef.current = value;
  });
  const onValueChangeRef = useRef(onValueChange);
  useIsomorphicLayoutEffect(() => {
    onValueChangeRef.current = onValueChange;
  });
  const setValue = useCallback(
    (next: number | null) => {
      const normalized = next != null && Number.isNaN(next) ? null : next;
      if (Object.is(normalized, valueRef.current)) return;
      valueRef.current = normalized;
      if (!controlled) setInternalValue(normalized);
      onValueChangeRef.current?.(normalized);
    },
    [controlled]
  );

  const [announcement, setAnnouncement] = useState<Announcement>({ text: '', count: 0 });
  const announce = useCallback((text: string) => {
    setAnnouncement((current) => ({ text, count: current.count + 1 }));
  }, []);
  const format = useCallback(
    (next: number | null) => formatNumber(next, locale, formatOptions),
    [locale, formatOptions]
  );
  const announceValue = useCallback(
    (next: number | null) => announce(next == null ? '' : format(next)),
    [announce, format]
  );

  const [addonIds, setAddonIds] = useState<string[]>([]);
  const registerAddon = useCallback((addonId: string) => {
    setAddonIds((current) => (current.includes(addonId) ? current : [...current, addonId]));
    return () => setAddonIds((current) => current.filter((item) => item !== addonId));
  }, []);
  const generatedId = useId();
  // `undefined` until the input registers on the client, `null` once it did without an id of its own.
  const [customInputId, setCustomInputId] = useState<string | null | undefined>(undefined);
  const registerInputId = useCallback((inputId: string | null) => {
    setCustomInputId(inputId);
    return () => setCustomInputId(undefined);
  }, []);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const setInputNode = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node;
  }, []);
  const [syncKey, setSyncKey] = useState(0);
  const resync = useCallback(() => setSyncKey((key) => key + 1), []);
  const committedRef = useRef<number | null>(value);
  const markCommitted = useCallback((next: number | null) => {
    committedRef.current = next;
  }, []);
  const revertToCommitted = useCallback(() => {
    setValue(committedRef.current);
    resync();
  }, [setValue, resync]);
  const onPasteRejectRef = useRef(onPasteReject);
  useIsomorphicLayoutEffect(() => {
    onPasteRejectRef.current = onPasteReject;
  });
  const rejectPaste = useCallback(
    (text: string) => {
      announce(pasteErrorMessage);
      onPasteRejectRef.current?.(text);
    },
    [announce, pasteErrorMessage]
  );

  const stepAmount = step ?? (info.percent ? 0.01 : 1);
  const context: NumberFieldContextValue = {
    locale,
    info,
    formatOptions,
    min,
    max,
    step,
    stepAmount,
    clampOnBlur,
    allowNegative: min == null || min < 0,
    allowWheel,
    value,
    setValue,
    defaultValue,
    disabled,
    readOnly,
    required,
    name,
    form,
    id: customInputId ?? generatedId,
    controlsId: customInputId === undefined ? undefined : (customInputId ?? generatedId),
    registerInputId,
    pasteErrorMessage,
    rejectPaste,
    markCommitted,
    revertToCommitted,
    roleDescription,
    describedBy: addonIds,
    registerAddon,
    format,
    announce,
    announceValue,
    inputRef,
    setInputNode,
    syncKey,
    resync,
  };
  return { context, announcement };
}

/** Registers a unit addon so the input is described by it. */
export function useAddonRegistration(id: string) {
  const { registerAddon } = useNumberFieldContext();
  useEffect(() => registerAddon(id), [registerAddon, id]);
}

/** Registers the input's own id (or its absence) with the root once the input is on the client. */
export function useInputIdRegistration(id: string | undefined) {
  const { registerInputId } = useNumberFieldContext();
  useEffect(() => registerInputId(id || null), [registerInputId, id]);
}

export type NumberInputEngineProps = {
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onPaste?: (event: ClipboardEvent<HTMLInputElement>) => void;
};

/**
 * The text and stepping engine of the Radix variant, which has no number primitive.
 * It keeps the typed text apart from the committed value, so partial input such as `-` or `1,`
 * never turns into `NaN`, and external value changes always reach the field.
 */
export function useNumberInputEngine(
  context: NumberFieldContextValue,
  handlers: NumberInputEngineProps
) {
  const { value, setValue, info, format, inputRef } = context;
  const formatted = format(value);
  const [text, setText] = useState(formatted);
  const textRef = useRef(text);
  const [focused, setFocused] = useState(false);
  const composingRef = useRef(false);
  const caretRef = useRef<number | null>(null);
  const [, rerender] = useState(0);
  const contextRef = useRef(context);
  useIsomorphicLayoutEffect(() => {
    contextRef.current = context;
  });

  const updateText = useCallback((next: string) => {
    textRef.current = next;
    setText(next);
  }, []);

  // External changes (a controlled value, a locale or format change) reach the text during render,
  // unless the user is mid-edit and the text already means the new value.
  const [synced, setSynced] = useState({ value, formatted });
  if (synced.value !== value || synced.formatted !== formatted) {
    setSynced({ value, formatted });
    const parsed = parseNumberText(text, info, { allowNegative: true });
    const editingSameValue =
      focused &&
      ((parsed.kind === 'value' && parsed.value === value) ||
        (parsed.kind === 'empty' && value === null) ||
        parsed.kind === 'partial');
    if (!editingSameValue) setText(formatted);
  }
  useIsomorphicLayoutEffect(() => {
    textRef.current = text;
  });

  useIsomorphicLayoutEffect(() => {
    if (caretRef.current != null) {
      inputRef.current?.setSelectionRange(caretRef.current, caretRef.current);
      caretRef.current = null;
    }
  });

  const commit = useCallback(() => {
    const current = contextRef.current;
    const resolution = resolveCommit(textRef.current, current);
    if (resolution.action === 'revert') {
      updateText(current.format(current.value));
    } else if (resolution.action === 'clear') {
      updateText('');
      current.setValue(null);
    } else {
      updateText(current.format(resolution.value));
      current.setValue(resolution.value);
      if (resolution.adjusted) current.announceValue(resolution.value);
    }
  }, [updateText]);

  const handleTyped = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const raw = input.value;
    const parsed = parseNumberText(raw, info, { allowNegative: context.allowNegative });
    if (parsed.kind === 'invalid') {
      caretRef.current = Math.max(
        0,
        (input.selectionStart ?? raw.length) - (raw.length - textRef.current.length)
      );
      rerender((count) => count + 1);
      return;
    }
    updateText(raw);
    if (parsed.kind === 'value') setValue(parsed.value);
    else if (parsed.kind === 'empty') setValue(null);
  };

  const step = (direction: 1 | -1, multiplier: number) => {
    const current = contextRef.current;
    const parsed = parseNumberText(textRef.current, current.info, { allowNegative: true });
    const from =
      parsed.kind === 'value' ? parsed.value : parsed.kind === 'empty' ? null : current.value;
    const next = stepValue(from, direction, multiplier, current);
    updateText(current.format(next));
    current.setValue(next);
    current.announceValue(next);
  };

  const jumpTo = (target: number) => {
    const current = contextRef.current;
    updateText(current.format(target));
    current.setValue(target);
    current.announceValue(target);
  };

  const stepRef = useRef(step);
  useIsomorphicLayoutEffect(() => {
    stepRef.current = step;
  });
  // React registers wheel listeners as passive, so a native listener is needed to preventDefault.
  useEffect(() => {
    const input = inputRef.current;
    if (!input || !context.allowWheel || context.disabled || context.readOnly) return undefined;
    const handleWheel = (event: WheelEvent) => {
      if (document.activeElement !== input || event.deltaY === 0) return;
      event.preventDefault();
      stepRef.current(event.deltaY < 0 ? 1 : -1, 1);
    };
    input.addEventListener('wheel', handleWheel, { passive: false });
    return () => input.removeEventListener('wheel', handleWheel);
  }, [context.allowWheel, context.disabled, context.readOnly, inputRef]);

  const inputMode: 'decimal' | 'numeric' =
    (info.maxFractionDigits ?? 1) > 0 ? 'decimal' : 'numeric';

  return {
    value: text,
    inputMode,
    onChange(event: ChangeEvent<HTMLInputElement>) {
      handlers.onChange?.(event);
      if (event.defaultPrevented || context.readOnly) return;
      if (composingRef.current) {
        updateText(event.currentTarget.value);
        return;
      }
      handleTyped(event);
    },
    onCompositionStart() {
      composingRef.current = true;
    },
    onCompositionEnd(event: { currentTarget: HTMLInputElement }) {
      composingRef.current = false;
      handleTyped(event as ChangeEvent<HTMLInputElement>);
    },
    onFocus(event: FocusEvent<HTMLInputElement>) {
      setFocused(true);
      handlers.onFocus?.(event);
    },
    onBlur(event: FocusEvent<HTMLInputElement>) {
      setFocused(false);
      if (!context.readOnly) commit();
      handlers.onBlur?.(event);
    },
    onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      handlers.onKeyDown?.(event);
      if (event.defaultPrevented || context.readOnly || context.disabled) return;
      if (event.key === 'Enter') {
        commit();
        return;
      }
      if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
      const large = event.shiftKey ? LARGE_STEP_MULTIPLIER : 1;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        step(event.key === 'ArrowUp' ? 1 : -1, large);
      } else if (event.key === 'PageUp' || event.key === 'PageDown') {
        event.preventDefault();
        step(event.key === 'PageUp' ? 1 : -1, LARGE_STEP_MULTIPLIER);
      } else if (event.key === 'Home' && context.min != null) {
        event.preventDefault();
        jumpTo(context.min);
      } else if (event.key === 'End' && context.max != null) {
        event.preventDefault();
        jumpTo(context.max);
      }
    },
    onPaste(event: ClipboardEvent<HTMLInputElement>) {
      handlers.onPaste?.(event);
      if (event.defaultPrevented || context.readOnly || context.disabled) return;
      event.preventDefault();
      const result = interpretPaste(event, context);
      if (!result.ok) {
        context.rejectPaste(event.clipboardData.getData('text/plain'));
        return;
      }
      updateText(result.text);
      commit();
    },
    commit,
    updateText,
  };
}
