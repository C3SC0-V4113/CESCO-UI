'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
  type Ref,
} from 'react';

import { TruncatedTextStatic, type TruncatedTextStaticProps } from './truncated-text-static';

import type { TruncatedTextLines } from '../lib/truncated-text-variants';

// Types only. The values live in their own server-safe files, because a value re-exported from a
// client module cannot be called from a Server Component.
export type {
  TruncatedTextLines,
  TruncatedTextVariantsOptions,
  TruncatedTextWidth,
} from '../lib/truncated-text-variants';
export type { TruncatedTextStaticProps } from './truncated-text-static';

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
 * server, on the first client render, and when ResizeObserver is not available.
 */
export function useTruncatedText(): TruncatedTextState {
  const state = useContext(StateContext);
  if (!state) throw new Error('useTruncatedText must be used within a TruncatedText.');
  return state;
}

export type TruncatedTextContentProps = TruncatedTextStaticProps;

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/**
 * The text that is cut off. The clamp is CSS and is in the server HTML, so the first paint is
 * already final. Without a `TruncatedText` around it, it is the pure `TruncatedTextStatic`: no
 * effects, no observers and no `data-truncated`. Inside a `TruncatedText`, it also measures the
 * overflow and reports it through `useTruncatedText` and `data-truncated`.
 */
export function TruncatedTextContent(props: TruncatedTextContentProps) {
  const hasRoot = useContext(SetterContext) !== null;
  return hasRoot ? <MeasuredTruncatedTextContent {...props} /> : <TruncatedTextStatic {...props} />;
}

function MeasuredTruncatedTextContent({
  lines = 1,
  width = 'full',
  ref,
  ...props
}: TruncatedTextContentProps) {
  const setIsTruncated = useContext(SetterContext)!;
  const state = useContext(StateContext);
  const [element, setElement] = useState<HTMLSpanElement | null>(null);
  const refCallback = useCallback(
    (node: HTMLSpanElement | null) => {
      setElement(node);
      assignRef(ref, node);
    },
    [ref]
  );

  const measure = useEffectEvent((): boolean | null => {
    if (!element || typeof ResizeObserver === 'undefined') return null;
    return isOverflowing(element, lines);
  });

  // Reads the layout after every commit that can change it, before the browser paints.
  useLayoutEffect(() => {
    setIsTruncated(measure());
  }, [element, lines, width, props.className, props.dir, setIsTruncated]);

  // Resizes of the box and changes of the font, the text or its children. Without ResizeObserver
  // the overflow cannot be detected, so nothing is observed and the state stays `null`.
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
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
  }, [element, setIsTruncated]);

  const truncated = lines !== 'none' && state?.isTruncated === true;

  return (
    <TruncatedTextStatic
      lines={lines}
      width={width}
      data-truncated={truncated ? '' : undefined}
      ref={refCallback}
      {...props}
    />
  );
}
