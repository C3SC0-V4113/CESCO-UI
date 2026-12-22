'use client';

import * as React from 'react';

/** `closed` -> `hover` (transient, mouse) -> `pinned` (persistent, explicit activation). */
type BooleanProp = boolean;

export type ToggletipMode = 'closed' | 'hover' | 'pinned';

export type ToggletipRootProps = {
  children?: React.ReactNode;
  /** Controlled open state. While `true` the panel stays open like a pinned one. */
  open?: BooleanProp;
  /** Initial open state when uncontrolled. The panel starts pinned. */
  defaultOpen?: BooleanProp;
  /** Called whenever the panel should open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Disables hover and activation and closes the panel. */
  disabled?: BooleanProp;
  /** Milliseconds the mouse rests on the trigger before the panel opens. */
  delay?: number;
  /** Milliseconds before a hover-opened panel closes after the pointer leaves the safe area. */
  closeDelay?: number;
};

type ToggletipContextValue = {
  open: BooleanProp;
  disabled: BooleanProp;
  statusText: string;
  triggerRef: React.RefObject<HTMLElement | null>;
  setTriggerElement: (element: HTMLElement | null) => void;
  setPanelElement: (element: HTMLElement | null) => void;
  setAnnouncement: (announcement: string | undefined) => void;
  setOpen: (open: boolean) => void;
  activate: () => void;
};

const ToggletipContext = React.createContext<ToggletipContextValue | null>(null);

/** Full internal state for the adapters. Not part of the public API. */
export function useToggletipContext() {
  const context = React.useContext(ToggletipContext);
  if (!context) throw new Error('useToggletip must be used within a Toggletip.');
  return context;
}

/** Reads and controls the toggletip. Must be called inside `Toggletip`. */
export function useToggletip(): { open: boolean; setOpen: (open: boolean) => void } {
  const { open, setOpen } = useToggletipContext();
  return { open, setOpen };
}

type Point = { x: number; y: number };

function cross(origin: Point, a: Point, b: Point) {
  return (a.x - origin.x) * (b.y - origin.y) - (a.y - origin.y) * (b.x - origin.x);
}

function convexHull(points: Point[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const build = (input: Point[]) => {
    const hull: Point[] = [];
    for (const point of input) {
      while (hull.length >= 2 && cross(hull[hull.length - 2]!, hull[hull.length - 1]!, point) <= 0)
        hull.pop();
      hull.push(point);
    }
    hull.pop();
    return hull;
  };
  return [...build(sorted), ...build([...sorted].reverse())];
}

function corners(rect: DOMRect): Point[] {
  return [
    { x: rect.left, y: rect.top },
    { x: rect.right, y: rect.top },
    { x: rect.right, y: rect.bottom },
    { x: rect.left, y: rect.bottom },
  ];
}

/**
 * True when the point is inside the trigger, the panel or the corridor between them.
 * The corridor is the convex hull of both real rectangles, so it follows the panel
 * wherever collision handling places it (above, below or to a side).
 */
function isInSafeArea(point: Point, trigger: Element | null, panel: Element | null) {
  if (!trigger) return false;
  const rects = [trigger, panel].filter(Boolean).map((element) => element!.getBoundingClientRect());
  const hull = convexHull(rects.flatMap(corners));
  if (hull.length < 3) return false;
  return hull.every((vertex, index) => {
    const next = hull[(index + 1) % hull.length]!;
    return cross(vertex, next, point) >= 0;
  });
}

const DIALOG_SELECTOR = 'dialog[open],[role="dialog"],[role="alertdialog"]';
const POPUP_SELECTOR = '[role="listbox"],[role="menu"]';

/**
 * A listbox or menu counts as an overlay only when it is an open popup: owned by an expanded
 * control, or rendered in a positioned layer. An inline list in normal flow is page content.
 */
function isOpenPopup(element: Element) {
  if (!element.matches(POPUP_SELECTOR)) return false;
  if (element.id) {
    for (const owner of document.querySelectorAll('[aria-expanded="true"]')) {
      const owned = `${owner.getAttribute('aria-controls') ?? ''} ${owner.getAttribute('aria-owns') ?? ''}`;
      if (owned.split(/\s+/).includes(element.id)) return true;
    }
  }
  for (
    let node: Element | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (node.matches(DIALOG_SELECTOR)) return false;
    const { position } = getComputedStyle(node);
    if (position === 'fixed' || position === 'absolute') return true;
  }
  return false;
}

/** The nearest overlay (dialog or open popup) that contains the element, if any. */
function overlayOf(element: Element | null) {
  for (let node = element; node; node = node.parentElement) {
    if (node.matches(DIALOG_SELECTOR) || isOpenPopup(node)) return node;
  }
  return null;
}

/**
 * True when focus is inside, or on a control that opened, another overlay that does not
 * contain the trigger, for example a Dialog, Select, Menu or Popover opened after the
 * toggletip was pinned. That layer is above the toggletip, so it receives Escape first.
 * The check runs in the capture phase, before any layer's own handler, because a
 * toggletip inside a Dialog must close before the Dialog does, which a bubble-phase
 * listener (or `defaultPrevented`) cannot guarantee for every base.
 */
function isCoveredByAnotherLayer(trigger: Element | null) {
  const active = document.activeElement;
  if (!active || active === document.body || !trigger) return false;
  const activeLayer = overlayOf(active);
  if (activeLayer && activeLayer !== overlayOf(trigger)) return true;
  return (
    active.matches(
      '[aria-haspopup][aria-expanded="true"],[role="combobox"][aria-expanded="true"]'
    ) && active !== trigger
  );
}

function isInside(target: EventTarget | null, ...elements: (Element | null)[]) {
  return target instanceof Node && elements.some((element) => element?.contains(target));
}

/**
 * Shared toggletip state and behavior for every base: one `closed -> hover -> pinned`
 * contract, mouse-only hover with a transit corridor, explicit activation that always
 * pins (or closes when already pinned), Escape and outside press from anywhere, and a
 * single live-region channel for announcing the text after an explicit activation.
 */
export function ToggletipRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  delay = 200,
  closeDelay = 150,
  activation = 'click',
}: ToggletipRootProps & {
  /**
   * How the trigger activates. `click` listens to the native click event; `press` leaves it
   * to the adapter, which calls `activate` (React Aria buttons cancel the native keyboard click).
   */
  activation?: 'click' | 'press';
}) {
  const [mode, setModeState] = React.useState<ToggletipMode>(defaultOpen ? 'pinned' : 'closed');
  const [statusText, setStatusText] = React.useState('');
  const [triggerElement, setTriggerElementState] = React.useState<HTMLElement | null>(null);

  const [wasDisabled, setWasDisabled] = React.useState(disabled);
  if (disabled !== wasDisabled) {
    // Disabling closes the panel; adjusting state during render avoids a flash of the old state.
    setWasDisabled(disabled);
    if (disabled) {
      setModeState('closed');
      setStatusText('');
    }
  }

  const open = !disabled && (openProp ?? mode !== 'closed');

  const triggerRef = React.useRef<HTMLElement | null>(null);
  const panelRef = React.useRef<HTMLElement | null>(null);
  const modeRef = React.useRef(mode);
  const openRef = React.useRef(open);
  const optionsRef = React.useRef({ onOpenChange, delay, closeDelay, disabled });
  const announcementRef = React.useRef<string | undefined>(undefined);
  const openTimer = React.useRef<number | undefined>(undefined);
  const closeTimer = React.useRef<number | undefined>(undefined);
  const announceFrame = React.useRef<number | undefined>(undefined);
  const triggerHovered = React.useRef(false);
  const suppressed = React.useRef(false);

  React.useLayoutEffect(() => {
    modeRef.current = mode;
    openRef.current = open;
    optionsRef.current = { onOpenChange, delay, closeDelay, disabled };
  });

  const clearOpenTimer = React.useCallback(() => {
    window.clearTimeout(openTimer.current);
    openTimer.current = undefined;
  }, []);
  const clearCloseTimer = React.useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = undefined;
  }, []);
  const cancelAnnouncement = React.useCallback(() => {
    if (announceFrame.current !== undefined) cancelAnimationFrame(announceFrame.current);
    announceFrame.current = undefined;
  }, []);

  const setMode = React.useCallback(
    (next: ToggletipMode) => {
      const wasOpen = openRef.current;
      modeRef.current = next;
      setModeState(next);
      if (next === 'closed') {
        cancelAnnouncement();
        setStatusText('');
      }
      const willOpen = next !== 'closed';
      if (willOpen !== wasOpen) optionsRef.current.onOpenChange?.(willOpen);
    },
    [cancelAnnouncement]
  );

  /** Writes the message into the persistent live region once the panel exists. */
  const announce = React.useCallback(() => {
    cancelAnnouncement();
    setStatusText('');
    let attempts = 0;
    const write = () => {
      announceFrame.current = undefined;
      if (!openRef.current) return;
      const text = announcementRef.current ?? panelRef.current?.textContent?.trim();
      if (text) {
        setStatusText(text);
      } else if (attempts++ < 10) {
        announceFrame.current = requestAnimationFrame(write);
      }
    };
    announceFrame.current = requestAnimationFrame(write);
  }, [cancelAnnouncement]);

  const closeNow = React.useCallback(() => {
    clearOpenTimer();
    clearCloseTimer();
    if (modeRef.current !== 'closed' || openRef.current) setMode('closed');
  }, [clearCloseTimer, clearOpenTimer, setMode]);

  const setTriggerElement = React.useCallback((element: HTMLElement | null) => {
    triggerRef.current = element;
    setTriggerElementState(element);
  }, []);
  const setPanelElement = React.useCallback((element: HTMLElement | null) => {
    panelRef.current = element;
  }, []);
  const setAnnouncement = React.useCallback((announcement: string | undefined) => {
    announcementRef.current = announcement;
  }, []);

  const setOpen = React.useCallback(
    (next: boolean) => {
      clearOpenTimer();
      clearCloseTimer();
      if (next) {
        if (!openRef.current || modeRef.current !== 'pinned') setMode('pinned');
      } else {
        closeNow();
      }
    },
    [clearCloseTimer, clearOpenTimer, closeNow, setMode]
  );

  /** The single activation path: click, tap, Enter or Space (or a press, for React Aria). */
  const activate = React.useCallback(() => {
    if (optionsRef.current.disabled) return;
    clearOpenTimer();
    clearCloseTimer();
    if (openRef.current && modeRef.current !== 'hover') {
      suppressed.current = triggerHovered.current;
      setMode('closed');
      return;
    }
    setMode('pinned');
    announce();
  }, [announce, clearCloseTimer, clearOpenTimer, setMode]);

  React.useEffect(
    () => () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
      if (announceFrame.current !== undefined) cancelAnimationFrame(announceFrame.current);
    },
    []
  );

  const insideSafeArea = (event: PointerEvent) =>
    isInSafeArea({ x: event.clientX, y: event.clientY }, triggerRef.current, panelRef.current);

  const scheduleClose = () => {
    if (closeTimer.current !== undefined) return;
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = undefined;
      if (modeRef.current === 'hover') setMode('closed');
    }, optionsRef.current.closeDelay);
  };

  const handleTriggerEnter = React.useEffectEvent((event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    triggerHovered.current = true;
    if (optionsRef.current.disabled || suppressed.current) return;
    clearCloseTimer();
    if (openRef.current || openTimer.current !== undefined) return;
    openTimer.current = window.setTimeout(() => {
      openTimer.current = undefined;
      if (
        triggerHovered.current &&
        !suppressed.current &&
        !openRef.current &&
        !optionsRef.current.disabled
      )
        setMode('hover');
    }, optionsRef.current.delay);
  });

  const handleTriggerLeave = React.useEffectEvent((event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    triggerHovered.current = false;
    suppressed.current = false;
    clearOpenTimer();
    if (modeRef.current === 'hover' && !insideSafeArea(event)) scheduleClose();
  });

  const handleClick = React.useEffectEvent(() => activate());

  const handleKeyDown = React.useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.isComposing) return;
    if (!openRef.current) {
      // A pending hover open is cancelled, but Escape still reaches whatever is on top.
      if (openTimer.current !== undefined) {
        clearOpenTimer();
        suppressed.current = triggerHovered.current;
      }
      return;
    }
    if (isCoveredByAnotherLayer(triggerRef.current)) return;
    suppressed.current = triggerHovered.current;
    event.stopPropagation();
    closeNow();
  });

  const handlePointerDown = React.useEffectEvent((event: PointerEvent) => {
    if (!openRef.current || isInside(event.target, triggerRef.current, panelRef.current)) return;
    closeNow();
  });

  const handlePointerMove = React.useEffectEvent((event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || modeRef.current !== 'hover') return;
    if (insideSafeArea(event)) clearCloseTimer();
    else scheduleClose();
  });

  const handlePointerOut = React.useEffectEvent((event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !event.relatedTarget && modeRef.current === 'hover')
      scheduleClose();
  });

  React.useEffect(() => {
    if (!triggerElement) return;
    const onEnter = (event: PointerEvent) => handleTriggerEnter(event);
    const onLeave = (event: PointerEvent) => handleTriggerLeave(event);
    const onClick = () => handleClick();
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    const onPointerDown = (event: PointerEvent) => handlePointerDown(event);
    const onPointerMove = (event: PointerEvent) => handlePointerMove(event);
    const onPointerOut = (event: PointerEvent) => handlePointerOut(event);
    triggerElement.addEventListener('pointerenter', onEnter);
    triggerElement.addEventListener('pointerleave', onLeave);
    if (activation === 'click') triggerElement.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerout', onPointerOut, true);
    return () => {
      triggerElement.removeEventListener('pointerenter', onEnter);
      triggerElement.removeEventListener('pointerleave', onLeave);
      triggerElement.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerout', onPointerOut, true);
    };
  }, [activation, triggerElement]);

  const value = React.useMemo<ToggletipContextValue>(
    () => ({
      open,
      disabled,
      statusText: open ? statusText : '',
      triggerRef,
      setTriggerElement,
      setPanelElement,
      setAnnouncement,
      setOpen,
      activate,
    }),
    [
      activate,
      disabled,
      open,
      setAnnouncement,
      setOpen,
      setPanelElement,
      setTriggerElement,
      statusText,
    ]
  );

  return <ToggletipContext.Provider value={value}>{children}</ToggletipContext.Provider>;
}

/**
 * Persistent, initially empty live region. It is the only channel that announces the
 * message, after an explicit activation, and it is emptied on close so reopening
 * announces the same text again.
 */
export function ToggletipStatus({ className, ...props }: React.ComponentProps<'span'>) {
  const { statusText } = useToggletipContext();
  return (
    <span data-slot="toggletip-status" role="status" className={className ?? 'sr-only'} {...props}>
      {statusText}
    </span>
  );
}

/** Connects the rendered panel and its optional accessible announcement to the toggletip. */
export function useToggletipPanel(announcement: string | undefined) {
  const { setAnnouncement, setPanelElement } = useToggletipContext();
  React.useEffect(() => {
    setAnnouncement(announcement);
    return () => setAnnouncement(undefined);
  }, [announcement, setAnnouncement]);
  return setPanelElement;
}

export const TOGGLETIP_CONTENT_CLASSNAME =
  'w-max max-w-[min(18rem,calc(100vw-1rem))] text-pretty select-text motion-reduce:animate-none';
