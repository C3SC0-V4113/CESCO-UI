'use client';

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type ConfirmVariant = 'default' | 'destructive';

/** What `onConfirm` may return. `false` keeps the dialog open without showing an error. */
type ConfirmResult = void | boolean | Promise<void | boolean>;

type ErrorMessage = string | ((error: unknown) => string);

const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const DEFAULT_PENDING_LABEL = 'Working…';
const DEFAULT_CONFIRM_LABEL = 'Confirm';
const DEFAULT_CANCEL_LABEL = 'Cancel';

type ConfirmDialogRootOptions = {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the open state changes. Close requests are ignored while an action is pending. */
  onOpenChange?: (open: boolean) => void;
  /** Text of the inline error shown when `onConfirm` rejects. */
  errorMessage?: ErrorMessage;
  /** Screen reader announcement while `onConfirm` is pending. */
  pendingLabel?: string;
};

type ConfirmDialogContextValue = {
  pending: boolean;
  /** Resolved message of the last `onConfirm` rejection, or `null`. */
  error: string | null;
  pendingLabel: string;
  /** Runs `onConfirm` with the busy lock, then closes the dialog on success. */
  run: (onConfirm?: () => ConfirmResult) => Promise<void>;
  /** Requests a close. It is ignored while an action is pending. */
  close: () => void;
};

const ConfirmDialogContext = createContext<ConfirmDialogContextValue | null>(null);

function useConfirmDialogContext() {
  const context = use(ConfirmDialogContext);
  if (!context) {
    throw new Error('ConfirmDialog parts must be rendered inside <ConfirmDialog>.');
  }
  return context;
}

function isPromiseLike(value: unknown): value is PromiseLike<void | boolean> {
  return typeof (value as PromiseLike<unknown> | undefined)?.then === 'function';
}

function resolveErrorMessage(error: unknown, errorMessage?: ErrorMessage) {
  if (typeof errorMessage === 'function') return errorMessage(error);
  if (typeof errorMessage === 'string') return errorMessage;
  if (error instanceof Error && error.message) return error.message;
  return DEFAULT_ERROR_MESSAGE;
}

/**
 * State of one dialog: controllable open state plus the busy lock around `onConfirm`.
 * Base adapters pass `open` and `onOpenChange` to their primitive and the `context` to
 * `ConfirmDialogContext`.
 */
function useConfirmDialogRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  errorMessage,
  pendingLabel = DEFAULT_PENDING_LABEL,
}: ConfirmDialogRootOptions) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [previousOpen, setPreviousOpen] = useState(openProp ?? uncontrolledOpen);
  const pendingRef = useRef(false);
  const mountedRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  const open = openProp ?? uncontrolledOpen;

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (previousOpen !== open) {
    setPreviousOpen(open);
    if (!open) setFailure(null);
  }

  const commitOpen = useCallback((next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChangeRef.current?.(next);
  }, []);

  const onOpenChangeGuarded = useCallback(
    (next: boolean) => {
      if (!next && pendingRef.current) return;
      commitOpen(next);
    },
    [commitOpen]
  );

  const run = useCallback(
    async (onConfirm?: () => ConfirmResult) => {
      if (pendingRef.current) return;
      setFailure(null);
      try {
        const returned = onConfirm?.();
        // Only asynchronous work locks the dialog. A synchronous check, such as form validation,
        // can keep the dialog open without flashing the busy state.
        let result: void | boolean;
        if (isPromiseLike(returned)) {
          pendingRef.current = true;
          setPending(true);
          result = await returned;
        } else {
          result = returned;
        }
        if (mountedRef.current && result !== false) commitOpen(false);
      } catch (error) {
        if (mountedRef.current) setFailure({ error });
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    },
    [commitOpen]
  );

  const close = useCallback(() => onOpenChangeGuarded(false), [onOpenChangeGuarded]);
  const error = failure ? resolveErrorMessage(failure.error, errorMessage) : null;
  const context = useMemo<ConfirmDialogContextValue>(
    () => ({ pending, error, pendingLabel, run, close }),
    [pending, error, pendingLabel, run, close]
  );

  return { open, onOpenChange: onOpenChangeGuarded, context };
}

type ConfirmBodyState = { pending: boolean };
type ConfirmBody = ReactNode | ((state: ConfirmBodyState) => ReactNode);

type ConfirmOptions = {
  title: ReactNode;
  description?: ReactNode;
  /** Label of the action button. */
  confirmLabel?: ReactNode;
  /** Label of the cancel button. */
  cancelLabel?: ReactNode;
  variant?: ConfirmVariant;
  /** Runs when the action is pressed. Reject to show an inline error, or return `false` to stay open. */
  onConfirm?: () => ConfirmResult;
  /** Extra content between the description and the buttons. */
  body?: ConfirmBody;
  errorMessage?: ErrorMessage;
  pendingLabel?: string;
};

type ConfirmDefaults = Pick<
  ConfirmOptions,
  'confirmLabel' | 'cancelLabel' | 'errorMessage' | 'pendingLabel' | 'variant'
>;

type ConfirmRequest = ConfirmOptions & {
  id: number;
  resolve: (confirmed: boolean) => void;
  /** Element that had focus when `confirm()` was called. */
  opener: HTMLElement | null;
};

type ConfirmController = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** The request on screen, or `null` once it settled. */
  request: ConfirmRequest | null;
  settle: (request: ConfirmRequest, confirmed: boolean) => void;
  /** Whether a rendered host is mounted. `confirm()` resolves `false` right away without one. */
  registerHost: () => () => void;
  defaults: ConfirmDefaults | undefined;
};

/**
 * Promise based confirmations. Concurrent `confirm()` calls are queued: they are shown one at a
 * time in call order, so a pending request is never replaced or dismissed by a later one.
 * Calls made before the dialog has mounted wait in the queue. Requests still waiting when the
 * hook's component unmounts, and calls made after that, resolve with `false`.
 */
function useConfirmController(defaults?: ConfirmDefaults): ConfirmController {
  const [queue, setQueue] = useState<ConfirmRequest[]>([]);
  const nextId = useRef(0);
  const hostMounted = useRef(false);
  const warnedRef = useRef(false);
  // Requests that have not settled yet. Filled synchronously by confirm(), so a request made in
  // the same batch as an unmount is still found and resolved by the cleanup below.
  const unsettled = useRef(new Set<ConfirmRequest>());
  // True from the first render so a child of the provider can call confirm() in its own mount
  // effect, which runs before this hook's effects.
  const controllerMounted = useRef(true);
  const unmountTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const registerHost = useCallback(() => {
    hostMounted.current = true;
    return () => {
      hostMounted.current = false;
    };
  }, []);

  useEffect(() => {
    controllerMounted.current = true;
    const pendingRequests = unsettled.current;
    // Cancels the settle of a simulated unmount (StrictMode) that remounted right away.
    clearTimeout(unmountTimer.current);
    return () => {
      unmountTimer.current = setTimeout(() => {
        controllerMounted.current = false;
        for (const request of pendingRequests) request.resolve(false);
        pendingRequests.clear();
      }, 0);
    };
  }, []);

  // Development diagnostic, checked after every commit of the owner. The host registers in an
  // effect of a descendant, which always runs before this one, so a missing host is real.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    if (unsettled.current.size === 0 || hostMounted.current || warnedRef.current) return;
    warnedRef.current = true;
    console.warn(
      'confirm() was called but no dialog is rendered. Render the `dialog` returned by useConfirm(), or wrap the app in <ConfirmProvider>.'
    );
  });

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        if (!controllerMounted.current) {
          resolve(false);
          return;
        }
        nextId.current += 1;
        const active = document.activeElement;
        const opener = active instanceof HTMLElement && active !== document.body ? active : null;
        const request: ConfirmRequest = { ...options, id: nextId.current, resolve, opener };
        unsettled.current.add(request);
        setQueue((current) => [...current, request]);
      }),
    []
  );

  const settle = useCallback((request: ConfirmRequest, confirmed: boolean) => {
    unsettled.current.delete(request);
    request.resolve(confirmed);
    setQueue((current) => current.filter((item) => item !== request));
  }, []);

  return { confirm, request: queue[0] ?? null, settle, registerHost, defaults };
}

/**
 * Drives the dialog of a confirm request. The last request stays rendered with `open` false so
 * the dialog can play its exit animation before the next request replaces it.
 */
function useConfirmHost({ request, settle, registerHost, defaults }: ConfirmController) {
  const [displayed, setDisplayed] = useState<ConfirmRequest | null>(request);
  const confirmedRef = useRef(false);

  if (request && request !== displayed) {
    setDisplayed(request);
  }

  const current = request ?? displayed;
  useEffect(() => registerHost(), [registerHost]);

  // Not async on purpose: a missing or synchronous onConfirm must not look pending.
  const onConfirm = useCallback((): ConfirmResult => {
    const returned = current?.onConfirm?.();
    if (isPromiseLike(returned)) {
      return Promise.resolve(returned).then((result) => {
        if (result !== false) confirmedRef.current = true;
        return result;
      });
    }
    if (returned !== false) confirmedRef.current = true;
    return returned;
  }, [current]);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (open || !request) return;
      const confirmed = confirmedRef.current;
      confirmedRef.current = false;
      settle(request, confirmed);
    },
    [request, settle]
  );

  // Primitives that have no trigger lose focus on close, so put it back where the call was made.
  const restoreFocus = useCallback(() => {
    const opener = current?.opener;
    if (opener?.isConnected) opener.focus();
  }, [current]);

  if (!current) return null;
  return {
    request: current,
    restoreFocus,
    open: request === current,
    onOpenChange,
    onConfirm,
    options: {
      confirmLabel: current.confirmLabel ?? defaults?.confirmLabel ?? DEFAULT_CONFIRM_LABEL,
      cancelLabel: current.cancelLabel ?? defaults?.cancelLabel ?? DEFAULT_CANCEL_LABEL,
      variant: current.variant ?? defaults?.variant ?? 'default',
      errorMessage: current.errorMessage ?? defaults?.errorMessage,
      pendingLabel: current.pendingLabel ?? defaults?.pendingLabel,
    },
  };
}

type ConfirmFunction = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFunction | null>(null);

/** Returns the `confirm` function of the closest `<ConfirmProvider>`. */
function useConfirmContext() {
  const confirm = use(ConfirmContext);
  if (!confirm) {
    throw new Error('useConfirmContext must be used inside <ConfirmProvider>.');
  }
  return { confirm };
}

export {
  ConfirmContext,
  ConfirmDialogContext,
  DEFAULT_CANCEL_LABEL,
  DEFAULT_CONFIRM_LABEL,
  useConfirmContext,
  useConfirmController,
  useConfirmDialogContext,
  useConfirmDialogRoot,
  useConfirmHost,
};
export type {
  ConfirmBody,
  ConfirmBodyState,
  ConfirmController,
  ConfirmDefaults,
  ConfirmDialogRootOptions,
  ConfirmFunction,
  ConfirmOptions,
  ConfirmRequest,
  ConfirmResult,
  ConfirmVariant,
  ErrorMessage,
};
