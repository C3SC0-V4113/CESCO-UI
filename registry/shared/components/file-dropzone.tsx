'use client';

import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

import {
  defaultFileDropzoneLabels,
  fileDropzoneAreaClassName,
} from '@/registry/shared/lib/file-dropzone-utils';
import {
  assignInputFiles,
  filesFromDataTransfer,
  intakeFiles,
  isFileDrag,
  type FileRejection,
  type FileRejectionReason,
} from '@/registry/shared/lib/file-validation';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

export type { FileRejection, FileRejectionReason };

type BooleanProp = boolean;

/** One occurrence of a file in the value. The id is stable across renders and unique per occurrence. */
export interface FileEntry {
  id: string;
  file: File;
}

/** The limits a rejection message can refer to. */
export interface FileDropzoneConstraints {
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  multiple: boolean;
  formatSize: (bytes: number) => string;
}

export interface FileDropzoneLabels {
  /** Accessible name of the drop area. */
  area: string;
  /** Idle text of the prompt. */
  drop: string;
  /** Text of the prompt while files are dragged over the area. */
  dropActive: string;
  /** Text of the Browse button. */
  browse: string;
  /** Accessible name of the file list. */
  list: string;
  remove: (name: string) => string;
  progress: (name: string) => string;
  /** Formats a size in bytes. The default uses decimal units, so 1 MB is 1,000,000 bytes. */
  formatSize: (bytes: number) => string;
  /** Visible text that states the limits. */
  hint: (constraints: FileDropzoneConstraints) => string;
  /** Announced once per batch that added files. */
  added: (count: number, names: string[]) => string;
  removed: (name: string, remaining: number) => string;
  /** Visible and announced text for one rejected file. */
  rejected: (name: string, reasons: string[]) => string;
  reasons: {
    tooMany: (constraints: FileDropzoneConstraints) => string;
    tooLarge: (constraints: FileDropzoneConstraints) => string;
    invalidType: (constraints: FileDropzoneConstraints) => string;
  };
}

/** Overrides for generated text. Only the strings that change are needed. */
export type FileDropzoneLabelOverrides = Partial<Omit<FileDropzoneLabels, 'reasons'>> & {
  reasons?: Partial<FileDropzoneLabels['reasons']>;
};

export type FileDropzoneProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onReset'> & {
  /** Controlled files. Pass `onValueChange` to receive changes. */
  value?: readonly File[];
  /** Initial files when uncontrolled. A form reset restores them. */
  defaultValue?: readonly File[];
  /** Called with the complete next value after files were added, removed or reset. */
  onValueChange?: (files: File[]) => void;
  /** Comma-separated `accept` tokens: `.pdf`, `image/png` or `image/*`. Also used as a chooser hint. */
  accept?: string;
  /** Hold several files. Without it, a new valid file replaces the current one. */
  multiple?: BooleanProp;
  /** Largest size of one file, in bytes. */
  maxSize?: number;
  /** Largest number of files when `multiple` is set. */
  maxFiles?: number;
  disabled?: BooleanProp;
  /** Called with every rejection of a batch, including files over the limits. */
  onReject?: (rejections: FileRejection[]) => void;
  /** Overrides for generated text. */
  labels?: FileDropzoneLabelOverrides;
};

export interface FileDropzoneState {
  /** The committed files. */
  files: File[];
  /** The committed files with stable per-occurrence ids. */
  entries: FileEntry[];
  /** Rejections of the last batch. Cleared by the next add, a removal or a reset. */
  rejections: FileRejection[];
  /** True while files are dragged over the area. */
  isDragging: boolean;
  /** Validates and adds files, like a drop or the Browse button does. */
  add: (files: File[]) => void;
  remove: (id: string) => void;
  clear: () => void;
}

interface InternalContext extends FileDropzoneState {
  disabled: boolean;
  multiple: boolean;
  accept: string | undefined;
  maxSize: number | undefined;
  maxFiles: number | undefined;
  labels: FileDropzoneLabels;
  constraints: FileDropzoneConstraints;
  describeRejection: (rejection: FileRejection) => string;
  announcement: { id: number; message: string } | null;
  hintId: string;
  errorsId: string;
  /** The id the rendered Hint carries, or null while no Hint is rendered. */
  registeredHintId: string | null;
  setHint: (id: string | null) => void;
  /** The id the mounted Errors part carries, or null while it is not mounted. */
  registeredErrorsId: string | null;
  setErrors: (id: string | null) => void;
  setDragging: (value: boolean) => void;
  /** Returns a check that turns false when the intake was cancelled by a reset, a clear, unmount or disabling. */
  beginIntake: () => () => boolean;
  syncVersion: number;
  /** Counts a hidden mirror input in or out, so the owners of all of them can reset the value. */
  trackMirror: (input: HTMLInputElement, present: boolean) => void;
  setTrigger: (element: HTMLElement | null) => void;
  registerRemove: (id: string, element: HTMLElement | null) => void;
  removeWithFocus: (id: string) => void;
}

const FileDropzoneContext = createContext<InternalContext | null>(null);
const FileDropzoneItemContext = createContext<FileEntry | null>(null);

export type FileDropzoneItemState = 'idle' | 'uploading' | 'processing' | 'error' | 'done';

export interface FileDropzoneItemProps extends Omit<ComponentProps<'li'>, 'children'> {
  entry: FileEntry;
  /** The attachment state. Uploads belong to the app, so it decides when a file is uploading or failed. */
  state?: FileDropzoneItemState;
  /** Replaces the size under the file name, for example an upload message. */
  description?: ReactNode;
  /** Parts that belong to the row: `FileDropzoneProgress` and `FileDropzoneRemove`. */
  children?: ReactNode;
}

interface FileDropzoneItemPrimitives {
  Attachment: ComponentType<{ state?: FileDropzoneItemState; children?: ReactNode }>;
  AttachmentMedia: ComponentType<{ children?: ReactNode }>;
  AttachmentContent: ComponentType<{ children?: ReactNode }>;
  AttachmentTitle: ComponentType<{ children?: ReactNode }>;
  AttachmentDescription: ComponentType<{ children?: ReactNode }>;
}

/** The row of one file, built from the attachment primitives of a base. */
export function FileDropzoneItemFrame({
  primitives: {
    Attachment,
    AttachmentMedia,
    AttachmentContent,
    AttachmentTitle,
    AttachmentDescription,
  },
  entry,
  state = 'done',
  description,
  className,
  children,
  ...props
}: FileDropzoneItemProps & { primitives: FileDropzoneItemPrimitives }) {
  const { labels } = useFileDropzoneInternal();
  return (
    <FileDropzoneItemContext.Provider value={entry}>
      <li
        data-slot="file-dropzone-item"
        className={cn(
          'max-w-full min-w-0 flex-none snap-start motion-reduce:**:data-[slot=attachment-title]:animate-none motion-reduce:**:data-[slot=progress-indicator]:transition-none',
          className
        )}
        {...props}
      >
        <Attachment state={state}>
          <AttachmentMedia>
            <IconPlaceholder
              lucide="FileIcon"
              tabler="IconFile"
              hugeicons="File01Icon"
              phosphor="FileIcon"
              remixicon="RiFileLine"
              aria-hidden="true"
            />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{entry.file.name}</AttachmentTitle>
            <AttachmentDescription>
              {description ?? labels.formatSize(entry.file.size)}
            </AttachmentDescription>
          </AttachmentContent>
          {children}
        </Attachment>
      </li>
    </FileDropzoneItemContext.Provider>
  );
}

/** Internal contract for the per-base parts. */
export function useFileDropzoneInternal(): InternalContext {
  const context = useContext(FileDropzoneContext);
  if (!context) throw new Error('File dropzone parts must be used inside <FileDropzone>.');
  return context;
}

/** The committed files, rejections and drag state, for custom compositions and upload wiring. */
export function useFileDropzone(): FileDropzoneState {
  const { files, entries, rejections, isDragging, add, remove, clear } = useFileDropzoneInternal();
  return { files, entries, rejections, isDragging, add, remove, clear };
}

/**
 * The ref of a Remove button: it registers the button for the focus handover and forwards the
 * consumer's ref, object or callback with an optional cleanup. The registration callback stays
 * the same when the consumer's ref changes identity, so React does not detach it, and a detach
 * is only ever the button leaving the page.
 */
export function useRemoveRef<T extends HTMLElement>(ref: Ref<T> | undefined, id: string) {
  const { registerRemove } = useFileDropzoneInternal();
  const node = useRef<T | null>(null);
  const forwarded = useRef<{ ref: Ref<T> | undefined; cleanup: unknown }>({
    ref,
    cleanup: undefined,
  });
  const give = (element: T) => {
    const held = forwarded.current;
    if (typeof held.ref === 'function') held.cleanup = held.ref(element);
    else if (held.ref) held.ref.current = element;
  };
  const take = () => {
    const held = forwarded.current;
    if (typeof held.ref === 'function') {
      if (typeof held.cleanup === 'function') held.cleanup();
      else held.ref(null);
      held.cleanup = undefined;
    } else if (held.ref) held.ref.current = null;
  };
  useLayoutEffect(() => {
    if (forwarded.current.ref === ref) return;
    if (node.current) take();
    forwarded.current.ref = ref;
    if (node.current) give(node.current);
    // `give` and `take` only read the forwarded ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);
  return useCallback(
    (element: T | null) => {
      registerRemove(id, element);
      node.current = element;
      if (element) give(element);
      else take();
    },
    // `give` and `take` only read the forwarded ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [registerRemove, id]
  );
}

export function useFileDropzoneItem(): FileEntry {
  const entry = useContext(FileDropzoneItemContext);
  if (!entry) throw new Error('This part must be used inside <FileDropzoneItem>.');
  return entry;
}

let entryCounter = 0;
const createEntry = (file: File): FileEntry => ({ id: `file-${++entryCounter}`, file });

/** Maps files to entries, reusing the entry of the same File occurrence so ids survive a re-render. */
function reconcile(previous: readonly FileEntry[], files: readonly File[]): FileEntry[] {
  const unused = [...previous];
  return files.map((file) => {
    const index = unused.findIndex((entry) => entry.file === file);
    if (index === -1) return createEntry(file);
    return unused.splice(index, 1)[0];
  });
}

const sameFiles = (entries: readonly FileEntry[], files: readonly File[]) =>
  entries.length === files.length && entries.every((entry, index) => entry.file === files[index]);

const emptyFiles: readonly File[] = [];

/** One polite announcement at a time, cleared after a few seconds. */
function useAnnouncer() {
  const [announcement, setAnnouncement] = useState<{ id: number; message: string } | null>(null);
  const announce = useCallback((message: string) => {
    setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
  }, []);
  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(null), 5000);
    return () => clearTimeout(timer);
  }, [announcement]);
  return { announcement, announce };
}

/**
 * Runs `onReset` after a native reset of the form that owns the dropzone, unless a listener
 * cancelled the reset. The owner is resolved when the reset is dispatched, because the browser
 * can change it without a render: a form mounted later, or replaced by one with the same id.
 */
function useFormReset(
  resolveOwners: () => (HTMLFormElement | null)[],
  root: RefObject<HTMLElement | null>,
  onReset: () => void
) {
  const latestReset = useRef(onReset);
  const latestOwners = useRef(resolveOwners);
  useEffect(() => {
    latestReset.current = onReset;
    latestOwners.current = resolveOwners;
  });
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  // Other listeners run after this one, so the outcome of the reset is read on the next task.
  const schedule = useCallback((event: Event) => {
    const { target } = event;
    if (!(target instanceof HTMLFormElement) || !latestOwners.current().includes(target)) return;
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      if (!event.defaultPrevented) latestReset.current();
    }, 0);
    timers.current.add(timer);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const pending = timers.current;
    const options = { capture: true, signal: controller.signal };
    document.addEventListener('reset', schedule, options);
    // A reset does not cross a shadow boundary, so a dropzone inside one listens there too.
    const scope = root.current?.getRootNode();
    if (scope instanceof ShadowRoot) scope.addEventListener('reset', schedule, options);
    return () => {
      controller.abort();
      for (const timer of pending) clearTimeout(timer);
      pending.clear();
    };
  }, [schedule, root]);
}

/** Where focus goes when a Remove button leaves the page: the next Remove, the previous one or Browse. */
function useFocusHandover() {
  const pendingFocus = useRef<{ removedId: string; candidates: string[] } | null>(null);
  const triggerElement = useRef<HTMLElement | null>(null);
  const removeButtons = useRef(new Map<string, HTMLElement>());
  const setTrigger = useCallback((element: HTMLElement | null) => {
    triggerElement.current = element;
  }, []);
  // A removed row detaches its Remove button, which confirms the removal: focus moves on then. A
  // controlled parent that refuses the removal keeps the row, so focus stays where it is.
  const registerRemove = useCallback((id: string, element: HTMLElement | null) => {
    if (element) {
      removeButtons.current.set(id, element);
      return;
    }
    removeButtons.current.delete(id);
    const focus = pendingFocus.current;
    if (focus?.removedId !== id) return;
    pendingFocus.current = null;
    const targetId = focus.candidates.find((candidate) => removeButtons.current.has(candidate));
    (targetId ? removeButtons.current.get(targetId) : triggerElement.current)?.focus();
  }, []);
  const expectFocus = useCallback((removedId: string, candidates: string[]) => {
    pendingFocus.current = { removedId, candidates };
  }, []);
  const cancelFocus = useCallback(() => {
    pendingFocus.current = null;
  }, []);
  return { expectFocus, cancelFocus, setTrigger, registerRemove };
}

/** The labels with the consumer's overrides applied, and the limits their messages refer to. */
function useResolvedLabels(
  overrides: FileDropzoneLabelOverrides | undefined,
  limits: Omit<FileDropzoneConstraints, 'formatSize'>
) {
  const { accept, maxSize, maxFiles, multiple } = limits;
  const labels = useMemo<FileDropzoneLabels>(
    () => ({
      ...defaultFileDropzoneLabels,
      ...overrides,
      reasons: { ...defaultFileDropzoneLabels.reasons, ...overrides?.reasons },
    }),
    [overrides]
  );
  const constraints = useMemo<FileDropzoneConstraints>(
    () => ({ accept, maxSize, maxFiles, multiple, formatSize: labels.formatSize }),
    [accept, maxSize, maxFiles, multiple, labels.formatSize]
  );
  return { labels, constraints };
}

function describeFileRejection(
  rejection: FileRejection,
  labels: FileDropzoneLabels,
  limits: FileDropzoneConstraints
) {
  const reasons = rejection.reasons.map((reason) => {
    if (reason === 'file-invalid-type') return labels.reasons.invalidType(limits);
    if (reason === 'file-too-large') return labels.reasons.tooLarge(limits);
    return labels.reasons.tooMany(limits);
  });
  return labels.rejected(rejection.file.name, reasons);
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/** Tracks the root element and the hidden mirror input, and forwards the root ref. */
function useRoot(ref: Ref<HTMLDivElement> | undefined) {
  const root = useRef<HTMLDivElement | null>(null);
  const mirrors = useRef(new Set<HTMLInputElement>());
  const trackMirror = useCallback((input: HTMLInputElement, present: boolean) => {
    if (present) mirrors.current.add(input);
    else mirrors.current.delete(input);
  }, []);
  const setRoot = useCallback(
    (element: HTMLDivElement | null) => {
      root.current = element;
      assignRef(ref, element);
    },
    [ref]
  );
  return { root, setRoot, mirrors, trackMirror };
}

/** The ids of the optional text parts that are mounted, so Browse only points at what exists. */
function useRegisteredParts() {
  const [registeredHintId, setHint] = useState<string | null>(null);
  const [registeredErrorsId, setErrors] = useState<string | null>(null);
  return useMemo(
    () => ({ registeredHintId, setHint, registeredErrorsId, setErrors }),
    [registeredHintId, registeredErrorsId]
  );
}

function FileDropzone({
  value,
  defaultValue,
  onValueChange,
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  disabled = false,
  onReject,
  labels: labelOverrides,
  className,
  children,
  ref,
  ...props
}: FileDropzoneProps) {
  const isControlled = value !== undefined;
  const [entries, setEntries] = useState<FileEntry[]>(() =>
    reconcile([], value ?? defaultValue ?? emptyFiles)
  );
  // A controlled value is adopted during render, so the entries never lag behind the parent.
  if (isControlled && !sameFiles(entries, value)) setEntries(reconcile(entries, value));
  const files = useMemo(() => entries.map((entry) => entry.file), [entries]);
  const [rejections, setRejections] = useState<FileRejection[]>([]);
  const [isDragging, setDragging] = useState(false);
  const registered = useRegisteredParts();
  const [syncVersion, setSyncVersion] = useState(0);
  const { root, setRoot, mirrors, trackMirror } = useRoot(ref);
  const baseId = useId();

  const { labels, constraints } = useResolvedLabels(labelOverrides, {
    accept,
    maxSize,
    maxFiles,
    multiple,
  });
  const latestProps = {
    isControlled,
    accept,
    multiple,
    maxSize,
    maxFiles,
    disabled,
    onValueChange,
    onReject,
    labels,
    constraints,
    defaultValue,
  };
  const latest = useRef(latestProps);
  useEffect(() => {
    latest.current = latestProps;
  });
  const entriesRef = useRef(entries);
  const generation = useRef(0);
  const isMounted = useRef(false);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);
  const pendingAnnouncement = useRef<{
    message: string;
    isCommitted: (entries: readonly FileEntry[]) => boolean;
  } | null>(null);
  const { expectFocus, cancelFocus, setTrigger, registerRemove } = useFocusHandover();
  const { announcement, announce } = useAnnouncer();

  // Entries reach this effect after a commit, which is when announcements and focus can follow.
  useEffect(() => {
    entriesRef.current = entries;
    const pending = pendingAnnouncement.current;
    if (pending?.isCommitted(entries)) {
      pendingAnnouncement.current = null;
      announce(pending.message);
    }
  }, [entries, announce]);

  const commit = useCallback(
    (
      next: FileEntry[],
      message: string | null,
      isCommitted: (entries: readonly FileEntry[]) => boolean
    ) => {
      const current = latest.current;
      pendingAnnouncement.current = null;
      if (current.isControlled) {
        if (message) pendingAnnouncement.current = { message, isCommitted };
      } else {
        entriesRef.current = next;
        setEntries(next);
        if (message) announce(message);
      }
      current.onValueChange?.(next.map((entry) => entry.file));
    },
    [announce]
  );

  const describeRejection = useCallback(
    (rejection: FileRejection) => describeFileRejection(rejection, labels, constraints),
    [labels, constraints]
  );

  const add = useCallback(
    (candidates: File[]) => {
      const current = latest.current;
      if (current.disabled || candidates.length === 0) return;
      const previous = entriesRef.current;
      const intake = intakeFiles(
        previous.map((entry) => entry.file),
        candidates,
        current
      );
      setRejections(intake.rejections);
      if (intake.rejections.length > 0) current.onReject?.(intake.rejections);
      const rejectedText = intake.rejections.map((rejection) =>
        describeFileRejection(rejection, current.labels, current.constraints)
      );
      if (intake.accepted.length === 0) {
        if (rejectedText.length > 0) announce(rejectedText.join(' '));
        return;
      }
      const added = intake.accepted.map(createEntry);
      const next = current.multiple ? [...previous, ...added] : added;
      const message = [
        current.labels.added(
          added.length,
          added.map((entry) => entry.file.name)
        ),
        ...rejectedText,
      ].join('. ');
      commit(next, message, (entries) =>
        added.every((entry) => entries.some((candidate) => candidate.file === entry.file))
      );
    },
    [announce, commit]
  );

  const removeEntry = useCallback(
    (id: string) => {
      const previous = entriesRef.current;
      const target = previous.find((entry) => entry.id === id);
      if (!target || latest.current.disabled) return;
      const next = previous.filter((entry) => entry.id !== id);
      setRejections([]);
      commit(next, latest.current.labels.removed(target.file.name, next.length), (entries) =>
        entries.every((entry) => entry.id !== id)
      );
    },
    [commit]
  );

  const remove = useCallback(
    (id: string) => {
      cancelFocus();
      removeEntry(id);
    },
    [cancelFocus, removeEntry]
  );

  const clear = useCallback(() => {
    if (latest.current.disabled) return;
    cancelFocus();
    generation.current += 1;
    setRejections([]);
    commit([], null, () => false);
  }, [cancelFocus, commit]);

  const removeWithFocus = useCallback(
    (id: string) => {
      const previous = entriesRef.current;
      const index = previous.findIndex((entry) => entry.id === id);
      if (index === -1) return;
      expectFocus(
        id,
        [previous[index + 1]?.id, previous[index - 1]?.id].filter(
          (candidate): candidate is string => candidate !== undefined
        )
      );
      removeEntry(id);
    },
    [expectFocus, removeEntry]
  );

  const beginIntake = useCallback(() => {
    const started = generation.current;
    return () => isMounted.current && started === generation.current && !latest.current.disabled;
  }, []);

  // A native form reset restores the default value. The owners are the forms of the hidden inputs,
  // which may sit outside the root, and the enclosing form only when there is no hidden input.
  useFormReset(
    () =>
      mirrors.current.size > 0
        ? Array.from(mirrors.current, (input) => input.form)
        : [root.current?.closest('form') ?? null],
    root,
    () => {
      if (!isMounted.current) return;
      const current = latest.current;
      generation.current += 1;
      pendingAnnouncement.current = null;
      cancelFocus();
      setRejections([]);
      const restored = reconcile([], current.defaultValue ?? emptyFiles);
      if (!current.isControlled) {
        entriesRef.current = restored;
        setEntries(restored);
      }
      current.onValueChange?.(restored.map((entry) => entry.file));
      // The browser emptied the hidden mirror, so it must be filled again.
      setSyncVersion((version) => version + 1);
    }
  );

  const context = useMemo<InternalContext>(
    () => ({
      files,
      entries,
      rejections,
      isDragging,
      add,
      remove,
      clear,
      disabled,
      multiple,
      accept,
      maxSize,
      maxFiles,
      labels,
      constraints,
      describeRejection,
      announcement,
      hintId: `${baseId}-hint`,
      errorsId: `${baseId}-errors`,
      ...registered,
      setDragging,
      beginIntake,
      syncVersion,
      trackMirror,
      setTrigger,
      registerRemove,
      removeWithFocus,
    }),
    [
      files,
      entries,
      rejections,
      isDragging,
      add,
      remove,
      clear,
      disabled,
      multiple,
      accept,
      maxSize,
      maxFiles,
      labels,
      constraints,
      describeRejection,
      announcement,
      baseId,
      registered,
      beginIntake,
      syncVersion,
      setTrigger,
      registerRemove,
      removeWithFocus,
      trackMirror,
    ]
  );

  return (
    <FileDropzoneContext.Provider value={context}>
      <div
        ref={setRoot}
        data-slot="file-dropzone"
        data-disabled={disabled ? '' : undefined}
        className={cn('flex min-w-0 flex-col gap-3', className)}
        {...props}
      >
        {children}
      </div>
    </FileDropzoneContext.Provider>
  );
}

/** The drop surface for Base UI and Radix: a labelled group with native drag and drop. */
function FileDropzoneArea({
  className,
  children,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  ...props
}: ComponentProps<'div'>) {
  const { disabled, isDragging, setDragging, add, labels } = useFileDropzoneInternal();
  // Enters minus leaves of the area and its children, so the state does not flicker over children.
  const depth = useRef(0);

  useEffect(() => {
    if (!isDragging) return;
    // A drag that ends elsewhere (Escape, dropped outside) never fires leave on the area.
    const reset = () => {
      depth.current = 0;
      setDragging(false);
    };
    window.addEventListener('dragend', reset);
    window.addEventListener('drop', reset);
    return () => {
      window.removeEventListener('dragend', reset);
      window.removeEventListener('drop', reset);
    };
  }, [isDragging, setDragging]);

  return (
    <div
      role="group"
      aria-label={labels.area}
      aria-disabled={disabled || undefined}
      data-slot="file-dropzone-area"
      data-dragging={isDragging ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn(fileDropzoneAreaClassName, className)}
      onDragEnter={(event) => {
        onDragEnter?.(event);
        if (!isFileDrag(event.dataTransfer)) return;
        event.preventDefault();
        depth.current += 1;
        if (!disabled) setDragging(true);
      }}
      onDragOver={(event) => {
        onDragOver?.(event);
        if (!isFileDrag(event.dataTransfer)) return;
        // Cancelling dragover is what makes the area a drop target, and keeps a missed drop from navigating.
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event);
        if (!isFileDrag(event.dataTransfer)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        onDrop?.(event);
        if (!isFileDrag(event.dataTransfer)) return;
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        if (disabled) return;
        add(filesFromDataTransfer(event.dataTransfer));
      }}
      {...props}
    >
      {children}
    </div>
  );
}

/** Visible instructions for the area. Children replace the idle text. */
function FileDropzonePrompt({ className, children, ...props }: ComponentProps<'p'>) {
  const { isDragging, labels } = useFileDropzoneInternal();
  return (
    <p
      data-slot="file-dropzone-prompt"
      className={cn(
        'flex flex-col items-center gap-2 font-medium text-foreground pointer-coarse:hidden',
        className
      )}
      {...props}
    >
      <IconPlaceholder
        lucide="UploadIcon"
        tabler="IconUpload"
        hugeicons="Upload01Icon"
        phosphor="UploadSimpleIcon"
        remixicon="RiUploadLine"
        aria-hidden="true"
        className="size-5 text-muted-foreground"
      />
      <span>{isDragging ? labels.dropActive : (children ?? labels.drop)}</span>
    </p>
  );
}

/** Visible limits. Children replace the generated text. */
function FileDropzoneHint({ className, children, id, ...props }: ComponentProps<'p'>) {
  const { hintId, labels, constraints, setHint } = useFileDropzoneInternal();
  const renderedId = id ?? hintId;
  const text = children ?? labels.hint(constraints);
  const hasText = Boolean(text);
  // The Browse button only points at the hint while it is rendered.
  useEffect(() => {
    setHint(hasText ? renderedId : null);
    return () => setHint(null);
  }, [hasText, renderedId, setHint]);
  if (!hasText) return null;
  return (
    <p
      id={renderedId}
      data-slot="file-dropzone-hint"
      className={cn('text-xs text-muted-foreground', className)}
      {...props}
    >
      {text}
    </p>
  );
}

/** Visible, persistent rejection text for the last batch. */
function FileDropzoneErrors({ className, id, ...props }: ComponentProps<'ul'>) {
  const { rejections, errorsId, describeRejection, setErrors } = useFileDropzoneInternal();
  const renderedId = id ?? errorsId;
  // The Browse button only points at the errors while this part is mounted.
  useEffect(() => {
    setErrors(renderedId);
    return () => setErrors(null);
  }, [renderedId, setErrors]);
  if (rejections.length === 0) return null;
  return (
    <ul
      id={renderedId}
      data-slot="file-dropzone-errors"
      className={cn('flex flex-col gap-1 text-xs text-destructive', className)}
      {...props}
    >
      {rejections.map((rejection) => (
        <li key={rejection.id}>{describeRejection(rejection)}</li>
      ))}
    </ul>
  );
}

/** A stable polite live region. Add it once; custom compositions must provide an equivalent. */
function FileDropzoneStatus({ className, ...props }: ComponentProps<'div'>) {
  const { announcement } = useFileDropzoneInternal();
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-slot="file-dropzone-status"
      className={cn('sr-only', className)}
      {...props}
    >
      {announcement ? <span key={announcement.id}>{announcement.message}</span> : null}
    </div>
  );
}

/**
 * An optional native-submit bridge. It mirrors the committed files into a hidden file input, so a
 * plain `<form>` posts them under `name`. It never opens a chooser and is not focusable.
 * A named empty file input still posts one empty File entry, as the browser does natively.
 */
function FileDropzoneInput({
  name,
  form,
  ref,
}: {
  name: string;
  /** The id of the form this input belongs to, when it is outside the form element. */
  form?: string;
  ref?: Ref<HTMLInputElement>;
}) {
  const { files, disabled, multiple, syncVersion, trackMirror } = useFileDropzoneInternal();
  const element = useRef<HTMLInputElement | null>(null);
  const setElement = useCallback(
    (input: HTMLInputElement | null) => {
      if (element.current) trackMirror(element.current, false);
      element.current = input;
      if (input) trackMirror(input, true);
      assignRef(ref, input);
    },
    [ref, trackMirror]
  );
  useEffect(() => {
    const input = element.current;
    if (!input) return;
    const isSupported = assignInputFiles(input, files);
    input.toggleAttribute('data-unsupported', !isSupported);
  }, [files, syncVersion]);
  return (
    <input
      ref={setElement}
      type="file"
      hidden
      tabIndex={-1}
      aria-hidden="true"
      data-slot="file-dropzone-input"
      name={name}
      form={form}
      multiple={multiple}
      disabled={disabled}
      onChange={() => undefined}
    />
  );
}

export {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneErrors,
  FileDropzoneHint,
  FileDropzoneInput,
  FileDropzonePrompt,
  FileDropzoneStatus,
};
