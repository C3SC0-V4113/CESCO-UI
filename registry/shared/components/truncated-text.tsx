'use client';

import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';

export type TruncatedTextLines = 1 | 2 | 3 | 4 | 5 | 6 | 'none';
export type TruncatedTextWidth = 'none' | 'full' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Classes per `lines` value. Every string is a static literal so Tailwind and the design
 * system linter can read it. Print always shows the full, wrapped text.
 */
const linesClasses: Record<TruncatedTextLines, string> = {
  1: 'block truncate print:overflow-visible print:text-clip print:whitespace-normal print:wrap-anywhere',
  2: 'block line-clamp-2 wrap-anywhere print:line-clamp-none',
  3: 'block line-clamp-3 wrap-anywhere print:line-clamp-none',
  4: 'block line-clamp-4 wrap-anywhere print:line-clamp-none',
  5: 'block line-clamp-5 wrap-anywhere print:line-clamp-none',
  6: 'block line-clamp-6 wrap-anywhere print:line-clamp-none',
  none: 'block wrap-anywhere',
};

const widthClasses: Record<TruncatedTextWidth, string> = {
  none: '',
  full: 'max-w-full',
  xs: 'max-w-xs',
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

type Measurement = {
  /** Reads the layout only. Never writes to the DOM, so many reads can run in one batch. */
  read: () => boolean | null;
  publish: (value: boolean | null) => void;
};

const measurements = new WeakMap<Element, Measurement>();
let sharedObserver: ResizeObserver | null = null;
let observedCount = 0;

function observeSize(element: Element, measurement: Measurement) {
  sharedObserver ??= new ResizeObserver((entries) => {
    const reads: [Measurement, boolean | null][] = [];
    for (const { target } of entries) {
      const measurement = measurements.get(target);
      if (measurement) reads.push([measurement, measurement.read()]);
    }
    for (const [measurement, value] of reads) measurement.publish(value);
  });
  measurements.set(element, measurement);
  observedCount += 1;
  sharedObserver.observe(element);

  return () => {
    sharedObserver?.unobserve(element);
    measurements.delete(element);
    observedCount -= 1;
    if (observedCount === 0) {
      sharedObserver?.disconnect();
      sharedObserver = null;
    }
  };
}

/** `scroll > client` on the clamped axis, with no tolerance, so a single pixel of overflow counts. */
function isOverflowing(element: HTMLElement, lines: TruncatedTextLines) {
  if (lines === 'none') return false;
  if (lines === 1) return element.scrollWidth > element.clientWidth;
  return element.scrollHeight > element.clientHeight;
}

// The clamp is a client-only enhancement. The server snapshot and the hydration render report
// `false`, so the text is complete and wrapped until the browser has taken over; browsers without
// ResizeObserver never clamp, because the overflow could not be detected.
const subscribeNever = () => () => undefined;
const canClamp = () => typeof ResizeObserver !== 'undefined';
const cannotClamp = () => false;

type TruncatedTextState = { isTruncated: boolean | null };

const StateContext = createContext<TruncatedTextState | null>(null);
const SetterContext = createContext<((isTruncated: boolean | null) => void) | null>(null);

export type TruncatedTextRootProps = { children?: ReactNode };

/**
 * Provides the truncation state to one `TruncatedTextContent` and to anything that reads
 * `useTruncatedText`. It renders no DOM.
 */
export function TruncatedText({ children }: TruncatedTextRootProps) {
  const [isTruncated, setIsTruncated] = useState<boolean | null>(null);
  const state = useMemo(() => ({ isTruncated }), [isTruncated]);

  return (
    <SetterContext value={setIsTruncated}>
      <StateContext value={state}>{children}</StateContext>
    </SetterContext>
  );
}

/**
 * Whether the text is cut off right now. `null` means it has not been measured yet: on the
 * server, on the first client render, and while the text is still shown in full.
 */
export function useTruncatedText(): TruncatedTextState {
  const state = useContext(StateContext);
  if (!state) throw new Error('useTruncatedText must be used within a TruncatedText.');
  return state;
}

export type TruncatedTextContentProps = Omit<ComponentProps<'span'>, 'title'> & {
  /** Lines to show before the text is cut off. `'none'` shows all of it. */
  lines?: TruncatedTextLines;
  /** Maximum width of the text. Use `className` for any other layout. */
  width?: TruncatedTextWidth;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/**
 * The text that is cut off. It renders the full, wrapped text on the server, on the first client
 * render, without JavaScript and in print; the clamp is switched on from an effect.
 */
export function TruncatedTextContent({
  lines = 1,
  width = 'full',
  className,
  ref,
  ...props
}: TruncatedTextContentProps) {
  const { isTruncated } = useTruncatedText();
  const setIsTruncated = useContext(SetterContext)!;
  const [element, setElement] = useState<HTMLSpanElement | null>(null);
  const clamped = useSyncExternalStore(subscribeNever, canClamp, cannotClamp);
  const refCallback = useCallback(
    (node: HTMLSpanElement | null) => {
      setElement(node);
      assignRef(ref, node);
    },
    [ref]
  );

  const measure = useEffectEvent((): boolean | null => {
    if (!element || !clamped) return null;
    return isOverflowing(element, lines);
  });

  // Reads the layout after every commit that can change it, before the browser paints.
  useLayoutEffect(() => {
    setIsTruncated(measure());
  }, [element, clamped, lines, width, className, props.dir, setIsTruncated]);

  // Resizes of the box and changes of the font, the text or its children.
  useEffect(() => {
    if (!element || !clamped) return;
    const stopObservingSize = observeSize(element, { read: measure, publish: setIsTruncated });

    let frame = 0;
    const mutations = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setIsTruncated(measure());
      });
    });
    mutations.observe(element, { characterData: true, childList: true, subtree: true });

    let active = true;
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    const remeasure = () => {
      if (active) setIsTruncated(measure());
    };
    fonts?.ready.then(remeasure, () => undefined);
    fonts?.addEventListener?.('loadingdone', remeasure);

    return () => {
      active = false;
      stopObservingSize();
      mutations.disconnect();
      if (frame) cancelAnimationFrame(frame);
      fonts?.removeEventListener?.('loadingdone', remeasure);
    };
  }, [element, clamped, setIsTruncated]);

  const truncated = clamped && lines !== 'none' ? isTruncated : false;

  return (
    <span
      data-slot="truncated-text"
      data-truncated={truncated ? '' : undefined}
      className={cn(
        'min-w-0',
        linesClasses[clamped ? lines : 'none'],
        widthClasses[width],
        className
      )}
      ref={refCallback}
      {...props}
    />
  );
}
