'use client';

import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from 'react';

import { Button } from '@/components/ui/button';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import { useMediaQuery } from '../hooks/use-media-query';

export type MarqueeOrientation = 'horizontal' | 'vertical';
export type MarqueeDirection = 'start' | 'end';
export type MarqueeGap = 'sm' | 'md' | 'lg';
export type MarqueeSize = 'sm' | 'md' | 'lg';

/** The most items an animated marquee repeats. More items are shown as a static list. */
const MAX_ITEMS = 20;
/** The most copies an animated marquee adds to the real list. A wider port is shown as a static list. */
const MAX_CLONES = 8;

// Every class is a static literal so Tailwind and the design system linter can read it.
const gapClasses: Record<MarqueeGap, string> = {
  sm: '[--cesco-marquee-gap:calc(var(--spacing)*2)]',
  md: '[--cesco-marquee-gap:calc(var(--spacing)*4)]',
  lg: '[--cesco-marquee-gap:calc(var(--spacing)*8)]',
};

const sizeClasses: Record<MarqueeSize, string> = {
  sm: '[--cesco-marquee-extent:calc(var(--spacing)*32)]',
  md: '[--cesco-marquee-extent:calc(var(--spacing)*48)]',
  lg: '[--cesco-marquee-extent:calc(var(--spacing)*64)]',
};

// The motion rules live in the classes of each part, gated on `screen` and on the browser allowing
// motion, so the keyframes in the item's `css` field are the only global CSS. Without the media
// match (reduced motion, print, no JavaScript) none of them applies and the list stays static.
const viewportClasses: Record<MarqueeOrientation, string> = {
  horizontal: [
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:flex',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[min-inline-size:0]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[contain:inline-size]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[justify-content:left]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[inline-direction=rtl]:[justify-content:right]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[@media(forced-colors:none)]:data-[enhanced]:data-[fade]:not-data-[paused]:[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[@media(forced-colors:none)]:data-[enhanced]:data-[fade]:not-data-[paused]:[mask-mode:alpha]',
  ].join(' '),
  vertical: [
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[block-size:var(--cesco-marquee-extent)]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[@media(forced-colors:none)]:data-[enhanced]:data-[fade]:not-data-[paused]:[mask-image:linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[@media(forced-colors:none)]:data-[enhanced]:data-[fade]:not-data-[paused]:[mask-mode:alpha]',
  ].join(' '),
};

// `--cesco-marquee-tiles` is set from a layout effect through the CSSOM, so the component adds no
// server `style` attribute of its own (an explicit `style` prop still renders) and a strict
// `style-src` policy still allows the motion. A consumer `className` is merged last on every part,
// so an equivalent utility in the same variant chain overrides these.
const contentClasses: Record<MarqueeOrientation, string> = {
  horizontal: [
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:flex',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[inline-size:max-content]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:flex-none',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:animate-[cesco-marquee-x_40s_linear_infinite]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[direction=end]:[animation-direction:reverse]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[inline-direction=rtl]:[--cesco-marquee-sign:1]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[paused]:[animation-play-state:paused]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[@media(hover:hover)]:data-[enhanced]:[[data-slot=marquee-viewport][data-enhanced][data-pause-on-hover]:hover>&]:[animation-play-state:paused]',
  ].join(' '),
  vertical: [
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:flex',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:flex-col',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[inline-size:100%]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:[block-size:max-content]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:animate-[cesco-marquee-y_40s_linear_infinite]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[direction=end]:[animation-direction:reverse]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[inline-direction=rtl]:[--cesco-marquee-sign:1]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:data-[enhanced]:data-[paused]:[animation-play-state:paused]',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[@media(hover:hover)]:data-[enhanced]:[[data-slot=marquee-viewport][data-enhanced][data-pause-on-hover]:hover>&]:[animation-play-state:paused]',
  ].join(' '),
};

const listClasses: Record<MarqueeOrientation, string> = {
  horizontal: [
    'm-0 flex list-none flex-row flex-wrap gap-(--cesco-marquee-gap) p-0',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:flex',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:flex-none',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:flex-nowrap',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:pe-(--cesco-marquee-gap)',
  ].join(' '),
  vertical: [
    'm-0 flex list-none flex-col gap-(--cesco-marquee-gap) p-0',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:flex',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:flex-none',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:flex-nowrap',
    '[@media_screen_and_(prefers-reduced-motion:no-preference)]:[[data-slot=marquee-content][data-enhanced]>&]:[padding-block-end:var(--cesco-marquee-gap)]',
  ].join(' '),
};

// The probe is the animated tile measured out of flow: one list with no wrapping and the same
// trailing gap the enhanced tiles get, so it has the size a tile has once the motion is on.
const probeClasses: Record<MarqueeOrientation, string> = {
  horizontal:
    'pointer-events-none invisible absolute start-0 top-0 m-0 flex w-max list-none flex-row flex-nowrap gap-(--cesco-marquee-gap) p-0 pe-(--cesco-marquee-gap) motion-reduce:hidden print:hidden',
  vertical:
    'pointer-events-none invisible absolute inset-x-0 top-0 m-0 flex list-none flex-col gap-(--cesco-marquee-gap) p-0 pb-(--cesco-marquee-gap) motion-reduce:hidden print:hidden',
};

// The extent is the clipping port measured out of flow: the viewport width, or the bounded height.
const extentClasses: Record<MarqueeOrientation, string> = {
  horizontal: 'pointer-events-none invisible absolute inset-x-0 top-0 h-0',
  vertical: 'pointer-events-none invisible absolute inset-x-0 top-0 h-(--cesco-marquee-extent)',
};

const tilesProperty = '--cesco-marquee-tiles';

const subscribeNever = () => () => undefined;
// The motion is a client-only enhancement. The server snapshot and the hydration render report
// `false`; browsers without ResizeObserver or `inert` never start it.
const canEnhanceNow = () =>
  typeof ResizeObserver !== 'undefined' &&
  typeof HTMLElement !== 'undefined' &&
  'inert' in HTMLElement.prototype;
const cannotEnhance = () => false;

type MarqueeApi = {
  /** The user's intent. Hovering the viewport pauses the motion without changing it. */
  isPaused: boolean;
  /** Whether the browser asks for reduced motion. The marquee is then a static list. */
  isReducedMotion: boolean;
  pause: () => void;
  play: () => void;
  toggle: () => void;
};

type MarqueeLayout = { tiles: number | null; isRtl: boolean };

type MarqueeContextValue = {
  api: MarqueeApi;
  orientation: MarqueeOrientation;
  direction: MarqueeDirection;
  shouldPauseOnHover: boolean;
  canEnhance: boolean;
  layout: MarqueeLayout;
  setLayout: (layout: MarqueeLayout) => void;
  /** The moving layout is on: a toggle is mounted, the browser can measure and the content fits. */
  enhanced: boolean;
  registerToggle: () => () => void;
  setPaused: (paused: boolean) => void;
};

const MarqueeContext = createContext<MarqueeContextValue | null>(null);
// Marks the parts rendered inside the clipping viewport. A toggle there is clipped with the
// content, so it must not count as the pause control.
const InsideViewportContext = createContext(false);

function useMarqueeContext(part: string) {
  const context = useContext(MarqueeContext);
  if (!context) throw new Error(`${part} must be used within a MarqueeRoot.`);
  return context;
}

/**
 * Reads and changes the pause state inside a `MarqueeRoot`. `isPaused` is the user's own choice,
 * so hovering the viewport or a browser that cannot animate never changes it.
 */
export function useMarquee(): MarqueeApi {
  const context = useContext(MarqueeContext);
  if (!context) throw new Error('useMarquee must be used within a MarqueeRoot.');
  return context.api;
}

export type MarqueeRootProps = ComponentProps<'div'> & {
  /** Axis of the motion. A vertical marquee needs the viewport `size`. */
  orientation?: MarqueeOrientation;
  /**
   * Where the content moves to: `'start'` is toward the inline start (left in LTR, right in RTL,
   * up when vertical), `'end'` is the opposite.
   */
  direction?: MarqueeDirection;
  /** Space between and after the items. */
  gap?: MarqueeGap;
  /** Pause while the pointer is over the viewport, on devices that can hover. */
  shouldPauseOnHover?: boolean;
  /** Controlled pause state. It needs `onPausedChange`: without it the marquee stays static. */
  isPaused?: boolean;
  /** Initial pause state of an uncontrolled marquee. */
  isDefaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
};

/**
 * Provides the pause state to one `MarqueeViewport`, one `MarqueeContent` and one `MarqueeToggle`,
 * and to anything that reads `useMarquee`. Without JavaScript, in print, with reduced motion, and
 * when no toggle is mounted, the items are a static wrapped list.
 */
export function MarqueeRoot({
  orientation = 'horizontal',
  direction = 'start',
  gap = 'md',
  shouldPauseOnHover = false,
  isPaused: pausedProp,
  isDefaultPaused = false,
  onPausedChange,
  className,
  ...props
}: MarqueeRootProps) {
  const [uncontrolledPaused, setUncontrolledPaused] = useState(isDefaultPaused);
  const isControlled = pausedProp !== undefined;
  const paused = isControlled ? pausedProp : uncontrolledPaused;
  const setPaused = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledPaused(next);
      onPausedChange?.(next);
    },
    [isControlled, onPausedChange]
  );

  const isReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canEnhance = useSyncExternalStore(subscribeNever, canEnhanceNow, cannotEnhance);
  const [layout, setLayoutState] = useState<MarqueeLayout>({ tiles: null, isRtl: false });
  const setLayout = useCallback(
    (next: MarqueeLayout) =>
      setLayoutState((current) =>
        current.tiles === next.tiles && current.isRtl === next.isRtl ? current : next
      ),
    []
  );
  const [toggles, setToggles] = useState(0);
  const registerToggle = useCallback(() => {
    setToggles((count) => count + 1);
    return () => setToggles((count) => count - 1);
  }, []);
  // A controlled marquee without onPausedChange could never be paused, so it stays static.
  const canPause = !isControlled || onPausedChange !== undefined;
  const enhanced = canEnhance && canPause && toggles > 0 && layout.tiles !== null;

  const api = useMemo<MarqueeApi>(
    () => ({
      isPaused: paused,
      isReducedMotion,
      pause: () => setPaused(true),
      play: () => setPaused(false),
      toggle: () => setPaused(!paused),
    }),
    [paused, isReducedMotion, setPaused]
  );
  const value = useMemo<MarqueeContextValue>(
    () => ({
      api,
      orientation,
      direction,
      shouldPauseOnHover,
      canEnhance,
      layout,
      setLayout,
      enhanced,
      registerToggle,
      setPaused,
    }),
    [
      api,
      orientation,
      direction,
      shouldPauseOnHover,
      canEnhance,
      layout,
      setLayout,
      enhanced,
      registerToggle,
      setPaused,
    ]
  );

  return (
    <MarqueeContext value={value}>
      <div
        data-slot="marquee"
        data-orientation={orientation}
        data-direction={direction}
        data-paused={paused ? '' : undefined}
        data-enhanced={enhanced ? '' : undefined}
        data-pause-on-hover={shouldPauseOnHover ? '' : undefined}
        className={cn('flex w-full flex-col items-start gap-2', gapClasses[gap], className)}
        {...props}
      />
    </MarqueeContext>
  );
}

export type MarqueeViewportProps = ComponentProps<'div'> & {
  /** Fade the content at both edges while it moves. */
  shouldFade?: boolean;
  /** Height of a vertical viewport while it moves. A horizontal viewport takes the width of its parent. */
  size?: MarqueeSize;
};

/** Clips the moving content. It holds one `MarqueeContent` as a direct child, and never the toggle. */
export function MarqueeViewport({
  shouldFade = false,
  size = 'md',
  className,
  ...props
}: MarqueeViewportProps) {
  const { api, orientation, shouldPauseOnHover, enhanced, layout } =
    useMarqueeContext('MarqueeViewport');
  return (
    <InsideViewportContext value>
      <div
        data-slot="marquee-viewport"
        data-orientation={orientation}
        data-enhanced={enhanced ? '' : undefined}
        data-paused={api.isPaused ? '' : undefined}
        data-pause-on-hover={shouldPauseOnHover ? '' : undefined}
        data-fade={shouldFade ? '' : undefined}
        data-size={size}
        data-inline-direction={enhanced ? (layout.isRtl ? 'rtl' : 'ltr') : undefined}
        className={cn(
          'relative w-full overflow-clip',
          sizeClasses[size],
          viewportClasses[orientation],
          className
        )}
        {...props}
      />
    </InsideViewportContext>
  );
}

export type MarqueeContentProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** Short text items, at most 20. Longer lists are shown as a static list. */
  items: readonly string[];
};

/**
 * Lays the items out as one list. While the marquee moves, that list is followed by hidden copies
 * of itself, so the loop has no seam. Items are text only, because the copies cannot be reached.
 */
export function MarqueeContent({ items, className, ...props }: MarqueeContentProps) {
  const { api, orientation, direction, canEnhance, layout, setLayout, enhanced } =
    useMarqueeContext('MarqueeContent');
  const probeRef = useRef<HTMLUListElement>(null);
  const extentRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const observerRef = useRef<{ observer: MutationObserver; measureAgain: () => void } | null>(null);
  const itemCount = items.length;
  // The measuring copy exists only where the motion can start, so the server, browsers that
  // cannot measure and lists over the budget render the text once.
  const isMeasurable = canEnhance && itemCount > 0 && itemCount <= MAX_ITEMS;

  // Counts the tiles: the real list plus enough copies that the track is longer than the port by
  // one tile, which is what lets the loop close. It writes nothing that outlasts the call.
  useLayoutEffect(() => {
    const probe = probeRef.current;
    const extent = extentRef.current;
    const mark = markRef.current;
    const content = contentRef.current;
    if (!isMeasurable || !probe || !extent || !mark || !content) {
      setLayout({ tiles: null, isRtl: false });
      return;
    }
    const viewport = content.closest<HTMLElement>('[data-slot="marquee-viewport"]');
    // A flip of the direction moves the mark without resizing anything. It can come from `dir`,
    // `class` or `style` on the row or any ancestor, or, under `dir="auto"`, from the text.
    const attributes = new MutationObserver(() => setLayout(measure()));
    const measure = (): MarqueeLayout => {
      const horizontal = orientation === 'horizontal';
      const tile = probe.getBoundingClientRect();
      const point = mark.getBoundingClientRect();
      const row = content.getBoundingClientRect();
      // The mark is an out-of-flow child of the animated row itself, so it sits at the row's
      // inline start whatever set the direction: `dir`, `dir="auto"` or CSS `direction`.
      const isRtl = point.left > row.left + row.width / 2;
      // The moving viewport is contained, so what counts is the port it would have once contained,
      // not the one it has now. In a parent that shrinks to fit its content that port collapses,
      // there is nothing to scroll through, and the list stays static. The viewport is contained
      // for the read only, and restored before anything is painted.
      const inlineStyle = viewport?.style.cssText ?? '';
      if (horizontal && viewport) {
        viewport.style.contain = 'inline-size';
        viewport.style.minInlineSize = '0';
      }
      const port = extent.getBoundingClientRect();
      if (horizontal && viewport) {
        viewport.style.cssText = inlineStyle;
        attributes.takeRecords();
      }
      const tileSize = horizontal ? tile.width : tile.height;
      const portSize = horizontal ? port.width : port.height;
      if (horizontal) {
        const narrowest = Math.min(
          ...Array.from(probe.children, (child) => child.getBoundingClientRect().width)
        );
        if (portSize < narrowest) return { tiles: null, isRtl };
      }
      if (!(tileSize > 0) || !(portSize > 0) || !Number.isFinite(portSize / tileSize)) {
        return { tiles: null, isRtl };
      }
      const copies = Math.max(1, Math.ceil(portSize / tileSize - 1e-6));
      return { tiles: copies > MAX_CLONES ? null : copies + 1, isRtl };
    };
    observerRef.current = { observer: attributes, measureAgain: () => setLayout(measure()) };
    setLayout(measure());
    const resizes = new ResizeObserver(() => setLayout(measure()));
    resizes.observe(probe);
    resizes.observe(extent);
    const filter = ['dir', 'class', 'style', 'lang'];
    // One registration per element: a second `observe` on the same node replaces the first. The
    // track watches its own attributes together with its text and list changes.
    attributes.observe(content, {
      attributes: true,
      attributeFilter: filter,
      characterData: true,
      childList: true,
      subtree: true,
    });
    for (let node = content.parentElement; node; node = node.parentElement) {
      attributes.observe(node, { attributes: true, attributeFilter: filter });
    }
    return () => {
      resizes.disconnect();
      attributes.disconnect();
      observerRef.current = null;
    };
  }, [isMeasurable, orientation, setLayout]);

  // The tile count reaches the keyframes as a custom property set through the CSSOM, which a strict
  // `style-src` allows. It is written in the same commit that adds or removes the copies, so the
  // divisor and the track never disagree. The observer's record of that write is dropped, and nothing else.
  const tileCount = enhanced ? layout.tiles : null;
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const next = tileCount === null ? '' : String(tileCount);
    if (content.style.getPropertyValue(tilesProperty) === next) return;
    // What was already queued is real. The write's own record is the only one dropped.
    const watcher = observerRef.current;
    const pending = watcher?.observer.takeRecords() ?? [];
    if (next === '') content.style.removeProperty(tilesProperty);
    else content.style.setProperty(tilesProperty, next);
    const written = watcher?.observer.takeRecords() ?? [];
    const others = written.filter(
      (record) =>
        !(
          record.type === 'attributes' &&
          record.attributeName === 'style' &&
          record.target === content
        )
    );
    if (pending.length + others.length > 0) watcher?.measureAgain();
  }, [tileCount]);

  // Equal items are told apart by how many came before them, so the keys stay stable.
  const seen = new Map<string, number>();
  const entries = items.map((item) => {
    const occurrence = seen.get(item) ?? 0;
    seen.set(item, occurrence + 1);
    return (
      <li
        key={`${item}:${occurrence}`}
        data-slot="marquee-item"
        className="rounded-full border bg-muted px-3 py-1 text-sm wrap-anywhere text-muted-foreground"
      >
        {item}
      </li>
    );
  });
  const tiles = enhanced ? layout.tiles : null;
  const clones = tiles === null ? 0 : tiles - 1;

  return (
    <>
      <div
        data-slot="marquee-content"
        data-orientation={orientation}
        data-direction={direction}
        data-enhanced={enhanced ? '' : undefined}
        data-paused={api.isPaused ? '' : undefined}
        data-inline-direction={enhanced ? (layout.isRtl ? 'rtl' : 'ltr') : undefined}
        className={cn(contentClasses[orientation], className)}
        {...props}
        ref={contentRef}
      >
        {isMeasurable ? (
          <span
            ref={markRef}
            data-slot="marquee-direction"
            aria-hidden="true"
            className="pointer-events-none absolute size-px"
          />
        ) : null}
        <ul data-slot="marquee-list" role="list" className={listClasses[orientation]}>
          {entries}
        </ul>
        {Array.from({ length: clones }, (_, index) => (
          <ul
            key={index}
            data-slot="marquee-clone"
            aria-hidden="true"
            inert
            className={cn(listClasses[orientation], 'hidden')}
          >
            {entries}
          </ul>
        ))}
      </div>
      {isMeasurable ? (
        <>
          <ul
            ref={probeRef}
            data-slot="marquee-probe"
            aria-hidden="true"
            inert
            className={probeClasses[orientation]}
          >
            {entries}
          </ul>
          <div
            ref={extentRef}
            data-slot="marquee-extent"
            aria-hidden="true"
            inert
            className={extentClasses[orientation]}
          ></div>
        </>
      ) : null}
    </>
  );
}

export type MarqueeToggleProps = {
  /** Accessible name while the marquee moves. */
  pauseLabel?: string;
  /** Accessible name while the marquee is paused. */
  playLabel?: string;
  className?: string;
};

/**
 * The persistent control that pauses and resumes the motion (WCAG 2.2.2). Render it beside the
 * viewport, never inside it and never hidden. It renders nothing until the marquee moves, so there
 * is never a button that does nothing. If the motion turns off while it
 * has focus, it stays, marked unavailable, until focus leaves.
 */
export function MarqueeToggle({
  pauseLabel = 'Pause marquee',
  playLabel = 'Play marquee',
  className,
}: MarqueeToggleProps) {
  const { api, enhanced, registerToggle, setPaused } = useMarqueeContext('MarqueeToggle');
  const isInsideViewport = useContext(InsideViewportContext);
  const [focused, setFocused] = useState(false);
  // A toggle inside the viewport is clipped with the content, so it never counts.
  useLayoutEffect(
    () => (isInsideViewport ? undefined : registerToggle()),
    [isInsideViewport, registerToggle]
  );

  const available = enhanced && !api.isReducedMotion && !isInsideViewport;
  if (!available && !focused) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      data-slot="marquee-toggle"
      aria-label={api.isPaused ? playLabel : pauseLabel}
      aria-disabled={available ? undefined : true}
      className={cn('print:hidden', className)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={() => {
        if (available) setPaused(!api.isPaused);
      }}
    >
      {api.isPaused ? (
        <IconPlaceholder
          lucide="PlayIcon"
          tabler="IconPlayerPlay"
          hugeicons="PlayIcon"
          phosphor="PlayIcon"
          remixicon="RiPlayFill"
        />
      ) : (
        <IconPlaceholder
          lucide="PauseIcon"
          tabler="IconPlayerPause"
          hugeicons="PauseIcon"
          phosphor="PauseIcon"
          remixicon="RiPauseFill"
        />
      )}
    </Button>
  );
}
