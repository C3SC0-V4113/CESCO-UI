'use client';

import { createDocument, type Editor, type Extensions } from '@tiptap/core';
import { Bold } from '@tiptap/extension-bold';
import { Code } from '@tiptap/extension-code';
import { Document } from '@tiptap/extension-document';
import { Italic } from '@tiptap/extension-italic';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Strike } from '@tiptap/extension-strike';
import { Text } from '@tiptap/extension-text';
import { Underline } from '@tiptap/extension-underline';
import { UndoRedo } from '@tiptap/extensions';
import { EditorState, Selection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { cn } from 'cn';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import {
  DEFAULT_RICH_TEXT_EDITOR_LABELS,
  RICH_TEXT_ACTION_FEATURE,
  isRichTextDocEmpty,
  normalizeRichTextFeatures,
  richTextAriaKeyShortcuts,
  richTextShortcutKeys,
  unknownRichTextFeatures,
  type RichTextAction,
  type RichTextEditorLabels,
  type RichTextFeature,
} from '../lib/rich-text-editor';

// Boolean props keep the plain names of native fields; the alias keeps them out of the lint's naming rule.
type BooleanProp = boolean;

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Props of the root. The value is an HTML string, `''` when the document has no content. */
export type RichTextEditorRootProps = {
  /**
   * Controlled HTML. A new value replaces the document. An edit the owner ignores is not rolled
   * back, so keep it in step with `onValueChange`. With Cache Components, render the editor inside
   * `<Suspense>` below a dynamic boundary (`await connection()`): Tiptap uses `Math.random()` on
   * creation and the prerender fails otherwise.
   */
  value?: string;
  /** Initial HTML of an uncontrolled editor. A form reset restores it. */
  defaultValue?: string;
  /** Called with the HTML after every edit, and after a reset that changes it. */
  onValueChange?: (value: string) => void;
  /**
   * The formats and behaviors the document supports. Fixed while the editor lives: a new array
   * with the same features, in any order, changes nothing, and a different set remounts the
   * editor, which resets the selection and the undo history.
   */
  features?: readonly RichTextFeature[];
  disabled?: BooleanProp;
  /** The text stays readable, selectable and submittable, and cannot be changed. */
  readOnly?: BooleanProp;
  invalid?: BooleanProp;
  required?: BooleanProp;
  labels?: Partial<RichTextEditorLabels>;
  /**
   * Called when the editor becomes ready, and with false if it is replaced. A form can keep its
   * submit button disabled until it is true, because the native mirror does not exist before.
   */
  onReadyChange?: (ready: boolean) => void;
  /** Called when focus leaves the whole widget, the toolbar included, not between its parts. */
  onBlur?: (event: FocusEvent<HTMLDivElement>) => void;
  className?: string;
  'data-slot'?: string;
  children?: ReactNode;
};

type ContentAttributes = Record<string, string>;

type RichTextEditorContextValue = {
  /** Internal. The public hook never returns it. */
  editor: Editor | null;
  features: readonly RichTextFeature[];
  value: string;
  ready: boolean;
  disabled: BooleanProp;
  readOnly: BooleanProp;
  invalid: BooleanProp;
  required: BooleanProp;
  /** True when the user can change the document. */
  editable: boolean;
  labels: RichTextEditorLabels;
  setContentAttributes: (attributes: ContentAttributes) => void;
  focus: () => void;
  reset: () => void;
};

const RichTextEditorContext = createContext<RichTextEditorContextValue | null>(null);

/** The state of the root, for the parts. Throws outside a `RichTextEditorRoot`. */
export function useRichTextEditorContext() {
  const context = useContext(RichTextEditorContext);
  if (!context) {
    throw new Error('Rich text editor parts must be rendered inside RichTextEditorRoot.');
  }
  return context;
}

const MARK_EXTENSIONS = {
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strike: Strike,
  code: Code,
  history: UndoRedo,
} as const;

function createExtensions(features: readonly RichTextFeature[]): Extensions {
  return [Document, Paragraph, Text, ...features.map((feature) => MARK_EXTENSIONS[feature])];
}

/** The canonical value: `''` for a document without content, otherwise the editor's HTML. */
const serialized = new WeakMap<object, string>();
function serialize(editor: Editor) {
  // A document never changes, so selection and focus changes reuse the last serialization.
  const doc = editor.state.doc;
  const cached = serialized.get(doc);
  if (cached !== undefined) return cached;
  const html = isRichTextDocEmpty(doc) ? '' : editor.getHTML();
  serialized.set(doc, html);
  return html;
}

/**
 * Replaces the whole document with a new editor state. The undo history starts over, so Undo can
 * never bring back what was there before. No `update` event fires: the caller reports the change.
 */
function replaceDocument(editor: Editor, html: string) {
  const doc = createDocument(html, editor.schema);
  const state = EditorState.create({
    doc,
    plugins: editor.state.plugins,
    selection: Selection.atEnd(doc),
  });
  editor.view.updateState(state);
  // A transaction that changes nothing tells every subscriber to read the new state.
  editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
}

const EMPTY_ATTRIBUTES: ContentAttributes = {};

function sameAttributes(a: ContentAttributes, b: ContentAttributes) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

type EngineProps = Omit<RichTextEditorRootProps, 'features' | 'defaultValue'> & {
  features: readonly RichTextFeature[];
  defaultValue: string;
  internalValue: string;
  onInternalValueChange: (value: string) => void;
};

function RichTextEditorEngine({
  value: valueProp,
  defaultValue,
  internalValue,
  onInternalValueChange,
  onValueChange,
  features,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  labels: labelsProp,
  onReadyChange,
  onBlur,
  className,
  'data-slot': dataSlot = 'rich-text-editor',
  children,
}: EngineProps) {
  const isControlled = valueProp !== undefined;
  const editable = !disabled && !readOnly;
  const rootRef = useRef<HTMLDivElement>(null);
  const [contentAttributes, setContentAttributes] = useState(EMPTY_ATTRIBUTES);
  const extensions = useMemo(() => createExtensions(features), [features]);
  // The editor starts from the value of the first render. Later values are applied by the sync below.
  const [initialContent] = useState(() => valueProp ?? internalValue);
  const editorProps = useMemo(() => ({ attributes: contentAttributes }), [contentAttributes]);
  const labels = useMemo(
    () => ({ ...DEFAULT_RICH_TEXT_EDITOR_LABELS, ...labelsProp }),
    [labelsProp]
  );
  // Tiptap calls these from its own events, so they read the props of the latest render.
  const latest = useRef({ isControlled, onValueChange, onInternalValueChange, onReadyChange });
  useIsomorphicLayoutEffect(() => {
    latest.current = { isControlled, onValueChange, onInternalValueChange, onReadyChange };
  });

  const editor = useEditor({
    extensions,
    content: initialContent,
    editable,
    editorProps,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    // The prose and editing styles come from classes on the content, not from a style tag.
    injectCSS: false,
    onCreate: ({ editor: created }) => {
      // Tells every selector to read the state of the new editor.
      created.view.dispatch(created.state.tr.setMeta('addToHistory', false));
      latest.current.onReadyChange?.(true);
    },
    onDestroy: () => latest.current.onReadyChange?.(false),
    onUpdate: ({ editor: updated }) => {
      const html = serialize(updated);
      if (!latest.current.isControlled) latest.current.onInternalValueChange(html);
      latest.current.onValueChange?.(html);
    },
  });

  // The canonical value, read from the document. It is null until the editor has been created.
  const snapshot = useEditorState<string | null>({
    editor,
    selector: ({ editor: current }) => (current ? serialize(current) : null),
  });
  // Ready once the editor exists and its first canonical value is known.
  const ready = editor !== null && snapshot !== null;

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable, false);
  }, [editor, editable]);

  // A controlled value is authoritative: when it differs from the document, the document follows.
  const syncValue = useCallback(() => {
    if (!editor || editor.isDestroyed || valueProp === undefined) return;
    // An IME composition is not interrupted. It is reconciled when the composition ends.
    if (editor.view.composing) return;
    if (createDocument(valueProp, editor.schema).eq(editor.state.doc)) return;
    replaceDocument(editor, valueProp);
  }, [editor, valueProp]);
  const syncValueRef = useRef(syncValue);
  useIsomorphicLayoutEffect(() => {
    syncValueRef.current = syncValue;
  });
  // Only a new controlled value moves the document. An edit reaches the parent first, and the
  // parent's value then arrives with the next render, so the document is never rolled back.
  useEffect(() => {
    syncValue();
  }, [syncValue]);
  const [compositionEnds, setCompositionEnds] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const handleCompositionEnd = (event: Event) => {
      if (editor.view.dom.contains(event.target as Node)) setCompositionEnds((count) => count + 1);
    };
    document.addEventListener('compositionend', handleCompositionEnd);
    return () => document.removeEventListener('compositionend', handleCompositionEnd);
  }, [editor]);
  // Once the composition has settled, the document follows the controlled value again.
  useEffect(() => {
    if (compositionEnds === 0) return;
    const timer = setTimeout(() => syncValueRef.current(), 0);
    return () => clearTimeout(timer);
  }, [compositionEnds]);

  const focus = useCallback(() => {
    if (!editor || editor.isDestroyed || disabled) return;
    if (editable) editor.commands.focus();
    else editor.view.dom.focus();
  }, [editor, disabled, editable]);

  const reset = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    const previous = serialize(editor);
    replaceDocument(editor, defaultValue);
    const next = serialize(editor);
    if (!isControlled) onInternalValueChange(next);
    if (next !== previous) onValueChange?.(next);
  }, [editor, defaultValue, isControlled, onInternalValueChange, onValueChange]);

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(event.relatedTarget)) return;
    onBlur?.(event);
  };

  const updateContentAttributes = useCallback((next: ContentAttributes) => {
    setContentAttributes((current) => (sameAttributes(current, next) ? current : next));
  }, []);

  const context = useMemo<RichTextEditorContextValue>(
    () => ({
      editor,
      features,
      value: snapshot ?? valueProp ?? internalValue,
      ready,
      disabled,
      readOnly,
      invalid,
      required,
      editable,
      labels,
      setContentAttributes: updateContentAttributes,
      focus,
      reset,
    }),
    [
      editor,
      features,
      snapshot,
      valueProp,
      internalValue,
      ready,
      disabled,
      readOnly,
      invalid,
      required,
      editable,
      labels,
      updateContentAttributes,
      focus,
      reset,
    ]
  );

  return (
    <RichTextEditorContext.Provider value={context}>
      <div
        ref={rootRef}
        data-slot={dataSlot}
        data-invalid={invalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        data-readonly={readOnly ? '' : undefined}
        onBlur={handleBlur}
        className={cn(
          'flex w-full min-w-0 flex-col rounded-lg border border-input bg-transparent transition-colors has-[.ProseMirror:focus-visible]:border-ring has-[.ProseMirror:focus-visible]:ring-3 has-[.ProseMirror:focus-visible]:ring-ring/50 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 dark:bg-input/30 data-disabled:opacity-50',
          className
        )}
      >
        {children}
      </div>
    </RichTextEditorContext.Provider>
  );
}

/**
 * Owns the editor and the value. It renders the frame (border, focus ring, invalid and disabled
 * states) and provides the state to the parts inside it.
 */
export function RichTextEditorRoot({
  features,
  defaultValue = '',
  ...props
}: RichTextEditorRootProps) {
  const key = normalizeRichTextFeatures(features).join(',');
  const stableFeatures = useMemo(() => (key ? (key.split(',') as RichTextFeature[]) : []), [key]);
  const [internalValue, setInternalValue] = useState(defaultValue);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const unknown = unknownRichTextFeatures(features);
    if (unknown.length > 0) {
      console.warn(`RichTextEditorRoot: unknown features ${unknown.join(', ')} are ignored.`);
    }
  }, [features]);

  return (
    // The key remounts the editor when the feature set changes. The value is kept, the history is not.
    <RichTextEditorEngine
      key={key}
      {...props}
      features={stableFeatures}
      defaultValue={defaultValue}
      internalValue={internalValue}
      onInternalValueChange={setInternalValue}
    />
  );
}

/** Pieces of the editor that every selector reads. */
type SelectorState = {
  isEmpty: boolean;
  isFocused: boolean;
  active: Record<RichTextAction, boolean>;
  can: Record<RichTextAction, boolean>;
};

const NO_ACTIONS: Record<RichTextAction, boolean> = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  code: false,
  undo: false,
  redo: false,
};

const MARK_NAMES = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strike',
  code: 'code',
} as const;

function readActive(editor: Editor, features: readonly RichTextFeature[]) {
  const active = { ...NO_ACTIONS };
  const enabled = new Set(features);
  for (const [action, name] of Object.entries(MARK_NAMES)) {
    if (enabled.has(RICH_TEXT_ACTION_FEATURE[action as keyof typeof MARK_NAMES])) {
      active[action as keyof typeof MARK_NAMES] = editor.isActive(name);
    }
  }
  return active;
}

function readCan(editor: Editor, features: readonly RichTextFeature[]) {
  const can = { ...NO_ACTIONS };
  const check = editor.can();
  if (features.includes('history')) {
    can.undo = check.undo();
    can.redo = check.redo();
  }
  return can;
}

/** Runs an action on the retained selection. Focus stays where it is. */
function runEditorAction(editor: Editor, action: RichTextAction) {
  const chain = editor.chain();
  switch (action) {
    case 'bold':
      return chain.toggleBold().run();
    case 'italic':
      return chain.toggleItalic().run();
    case 'underline':
      return chain.toggleUnderline().run();
    case 'strike':
      return chain.toggleStrike().run();
    case 'code':
      return chain.toggleCode().run();
    case 'undo':
      return chain.undo().run();
    case 'redo':
      return chain.redo().run();
  }
}

/** The state `useRichTextEditor` returns. It never exposes the Tiptap editor. */
export type RichTextEditorState = {
  /** False until the editor exists in the browser. Do not submit a form before it is true. */
  ready: boolean;
  /** The canonical HTML, `''` when the document has no content. Treat it as untrusted. */
  value: string;
  isEmpty: boolean;
  /** True while the editable area has focus. */
  isFocused: boolean;
  disabled: BooleanProp;
  readOnly: BooleanProp;
  invalid: BooleanProp;
  required: BooleanProp;
  features: readonly RichTextFeature[];
  /** Whether the action's format is on at the selection. Always false for history actions. */
  isActive: (action: RichTextAction) => boolean;
  /** Whether the action is allowed now: the editor is editable and the feature is on. */
  canRun: (action: RichTextAction) => boolean;
  /** Runs an action. Returns false when it is not allowed or changed nothing. */
  run: (action: RichTextAction) => boolean;
  /** Moves focus to the editable area. */
  focus: () => void;
  /** The text of the document without formatting. */
  getText: () => string;
};

/** State and guarded actions of the closest `RichTextEditorRoot`, for custom parts and the app. */
export function useRichTextEditor(): RichTextEditorState {
  const context = useRichTextEditorContext();
  const { editor, features } = context;
  const state = useEditorState<SelectorState | null>({
    editor,
    selector: ({ editor: current }) =>
      current
        ? {
            isEmpty: isRichTextDocEmpty(current.state.doc),
            isFocused: current.isFocused,
            active: readActive(current, features),
            can: readCan(current, features),
          }
        : null,
  });

  const run = useCallback(
    (action: RichTextAction) => {
      if (!editor || editor.isDestroyed || !context.editable) return false;
      if (!features.includes(RICH_TEXT_ACTION_FEATURE[action])) return false;
      return runEditorAction(editor, action);
    },
    [editor, features, context.editable]
  );

  return {
    ready: context.ready,
    value: context.value,
    isEmpty: state?.isEmpty ?? true,
    isFocused: state?.isFocused ?? false,
    disabled: context.disabled,
    readOnly: context.readOnly,
    invalid: context.invalid,
    required: context.required,
    features,
    isActive: (action) => state?.active[action] ?? false,
    canRun: (action) =>
      context.editable &&
      features.includes(RICH_TEXT_ACTION_FEATURE[action]) &&
      (isMarkAction(action) || (state?.can[action] ?? false)),
    run,
    focus: context.focus,
    getText: () => (editor && !editor.isDestroyed ? editor.getText() : ''),
  };
}

function isMarkAction(action: RichTextAction) {
  return action !== 'undo' && action !== 'redo';
}

const subscribe = () => () => {};
// The same test ProseMirror uses to read `Mod`, so the hint always matches the binding.
const getIsMac = (): boolean | null => /Mac|iP(hone|[oa]d)/.test(navigator.platform);
const getServerIsMac = (): boolean | null => null;

/**
 * True on Apple platforms, false elsewhere, and null on the server and during hydration, so a
 * shortcut is never guessed.
 */
function usePlatformIsMac() {
  return useSyncExternalStore(subscribe, getIsMac, getServerIsMac);
}

/** What an action button needs, shared by every base. */
export type RichTextActionState = {
  /** False when the root does not have the feature. The part should render nothing. */
  supported: boolean;
  label: string;
  /** True for the mark actions, which are toggle buttons with `aria-pressed`. */
  isToggle: boolean;
  pressed: boolean;
  disabled: BooleanProp;
  /** The keys to show in the tooltip, or null until the platform is known. */
  shortcutKeys: string[] | null;
  /** Value for `aria-keyshortcuts`, or undefined until the platform is known. */
  ariaKeyShortcuts: string | undefined;
  run: () => void;
};

/** The state and the handler of one toolbar action. */
export function useRichTextAction(action: RichTextAction, ariaLabel?: string): RichTextActionState {
  const context = useRichTextEditorContext();
  const { editor, features, labels, editable, ready } = context;
  const feature = RICH_TEXT_ACTION_FEATURE[action];
  const supported = features.includes(feature);
  const isToggle = isMarkAction(action);
  const isMac = usePlatformIsMac();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && !supported) {
      console.warn(
        `The ${action} action needs the "${feature}" feature. Add it to the features of RichTextEditorRoot.`
      );
    }
  }, [supported, action, feature]);

  const state = useEditorState<{ pressed: boolean; canRun: boolean } | null>({
    editor,
    selector: ({ editor: current }) => {
      if (!current || !supported) return null;
      return {
        pressed: isToggle ? current.isActive(MARK_NAMES[action as keyof typeof MARK_NAMES]) : false,
        canRun: isToggle ? true : action === 'undo' ? current.can().undo() : current.can().redo(),
      };
    },
  });

  const run = () => {
    if (!editor || editor.isDestroyed || !editable || !supported) return;
    runEditorAction(editor, action);
    // A disabled button cannot keep focus, so hand it to the text when history runs out.
    if (!isToggle && !(action === 'undo' ? editor.can().undo() : editor.can().redo())) {
      context.focus();
    }
  };

  return {
    supported,
    label: ariaLabel ?? labels[action],
    isToggle,
    pressed: state?.pressed ?? false,
    disabled: !ready || !editable || !(state?.canRun ?? false),
    shortcutKeys: isMac === null ? null : richTextShortcutKeys(action, isMac),
    ariaKeyShortcuts: isMac === null ? undefined : richTextAriaKeyShortcuts(action, isMac),
    run,
  };
}

/** The default icon of an action. A part's `children` replace it. */
export function RichTextActionIcon({ action }: { action: RichTextAction }) {
  switch (action) {
    case 'bold':
      return (
        <IconPlaceholder
          lucide="BoldIcon"
          tabler="IconBold"
          hugeicons="TextBoldIcon"
          phosphor="TextBIcon"
          remixicon="RiBold"
        />
      );
    case 'italic':
      return (
        <IconPlaceholder
          lucide="ItalicIcon"
          tabler="IconItalic"
          hugeicons="TextItalicIcon"
          phosphor="TextItalicIcon"
          remixicon="RiItalic"
        />
      );
    case 'underline':
      return (
        <IconPlaceholder
          lucide="UnderlineIcon"
          tabler="IconUnderline"
          hugeicons="TextUnderlineIcon"
          phosphor="TextUnderlineIcon"
          remixicon="RiUnderline"
        />
      );
    case 'strike':
      return (
        <IconPlaceholder
          lucide="StrikethroughIcon"
          tabler="IconStrikethrough"
          hugeicons="TextStrikethroughIcon"
          phosphor="TextStrikethroughIcon"
          remixicon="RiStrikethrough"
        />
      );
    case 'code':
      return (
        <IconPlaceholder
          lucide="CodeIcon"
          tabler="IconCode"
          hugeicons="CodeIcon"
          phosphor="CodeIcon"
          remixicon="RiCodeLine"
        />
      );
    case 'undo':
      return (
        <IconPlaceholder
          lucide="Undo2Icon"
          tabler="IconArrowBackUp"
          hugeicons="Undo02Icon"
          phosphor="ArrowUUpLeftIcon"
          remixicon="RiArrowGoBackLine"
        />
      );
    case 'redo':
      return (
        <IconPlaceholder
          lucide="Redo2Icon"
          tabler="IconArrowForwardUp"
          hugeicons="Redo02Icon"
          phosphor="ArrowUUpRightIcon"
          remixicon="RiArrowGoForwardLine"
        />
      );
  }
}

/** The tooltip text of an action: its name and, once the platform is known, its shortcut. */
export function RichTextActionHint({ label, keys }: { label: string; keys: string[] | null }) {
  return (
    <>
      {label}
      {keys ? (
        <kbd data-slot="kbd" className="rounded-sm bg-background/20 px-1 text-xs">
          {keys.join('+')}
        </kbd>
      ) : null}
    </>
  );
}

/** Props for the toolbar: Escape inside it returns focus to the editable area. */
export function useRichTextToolbar(ariaLabel?: string) {
  const { labels, focus } = useRichTextEditorContext();
  return {
    label: ariaLabel ?? labels.toolbar,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      // An open tooltip dismisses itself on the same key and marks the event as handled.
      if (event.key !== 'Escape') return;
      event.preventDefault();
      focus();
    },
  };
}

/** The editable area ids and ARIA wiring that the app passes to `RichTextEditorContent`. */
export type RichTextEditorContentProps = {
  /** The id of the editable element, for `aria-controls`, a label's `aria-labelledby` and tests. */
  id?: string;
  /** Visible hint while the document is empty. It is not the name: label the field too. */
  placeholder?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Receives the editable element once the editor exists. */
  ref?: Ref<HTMLElement>;
  className?: string;
  'data-slot'?: string;
};

/**
 * The editable area. Its element has `role="textbox"` and is the one that is focused, labelled,
 * and described. Until the editor is ready it shows a pending shell of the same height.
 */
export function RichTextEditorContent({
  id,
  placeholder,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  ref,
  className,
  'data-slot': dataSlot = 'rich-text-editor-content',
}: RichTextEditorContentProps) {
  const {
    editor,
    labels,
    ready,
    editable,
    disabled,
    readOnly,
    invalid,
    required,
    setContentAttributes,
  } = useRichTextEditorContext();
  const isEmpty = useEditorState<boolean>({
    editor,
    selector: ({ editor: current }) => (current ? isRichTextDocEmpty(current.state.doc) : true),
  });

  const hasName = Boolean(ariaLabel ?? ariaLabelledBy);
  const attributes = useMemo(() => {
    const next: ContentAttributes = {
      'data-slot': 'rich-text-editor-textbox',
      'aria-multiline': 'true',
      class:
        'relative min-h-24 px-2.5 py-2 text-base break-words whitespace-break-spaces outline-none md:text-sm [font-variant-ligatures:none] [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_p]:m-0',
    };
    if (id) next.id = id;
    if (ariaLabelledBy) next['aria-labelledby'] = ariaLabelledBy;
    if (ariaLabel) next['aria-label'] = ariaLabel;
    if (!hasName) next['aria-label'] = labels.editor;
    if (ariaDescribedBy) next['aria-describedby'] = ariaDescribedBy;
    if (placeholder) next['aria-placeholder'] = placeholder;
    if (invalid) next['aria-invalid'] = 'true';
    if (required) next['aria-required'] = 'true';
    if (readOnly) {
      next['aria-readonly'] = 'true';
      // A read-only area is not editable, but it stays a stop for the keyboard and for selection.
      next.tabindex = '0';
    }
    if (disabled) next['aria-disabled'] = 'true';
    return next;
  }, [
    id,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    hasName,
    labels.editor,
    placeholder,
    invalid,
    required,
    readOnly,
    disabled,
  ]);
  useIsomorphicLayoutEffect(() => {
    setContentAttributes(attributes);
  }, [attributes, setContentAttributes]);

  useEffect(() => {
    if (!editor || !ref) return undefined;
    const node = editor.view.dom as HTMLElement;
    if (typeof ref === 'function') {
      ref(node);
      return () => {
        ref(null);
      };
    }
    ref.current = node;
    return () => {
      ref.current = null;
    };
  }, [editor, ref]);

  return (
    <div
      data-slot={dataSlot}
      data-editable={editable ? '' : undefined}
      className={cn('relative min-w-0 cursor-text', disabled && 'cursor-not-allowed', className)}
    >
      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div
          aria-busy="true"
          data-slot="rich-text-editor-shell"
          className="min-h-24 px-2.5 py-2 text-base text-muted-foreground md:text-sm"
        >
          {labels.loading}
        </div>
      )}
      {ready && placeholder && isEmpty ? (
        <span
          aria-hidden="true"
          data-slot="rich-text-editor-placeholder"
          className="pointer-events-none absolute top-2 left-2.5 text-base text-muted-foreground select-none md:text-sm"
        >
          {placeholder}
        </span>
      ) : null}
    </div>
  );
}

/** Props of the hidden input that mirrors the value for a native form. */
export type RichTextEditorInputProps = {
  /** Name the HTML is submitted under. */
  name: string;
  /** The id of a form that is not an ancestor. */
  form?: string;
  'data-slot'?: string;
};

/**
 * Mirrors the HTML in a hidden input so a native form submits it, and restores `defaultValue`
 * when that form is reset. A disabled editor is not submitted; a read-only one is. The input
 * does not exist until the editor is ready, so a form cannot submit a missing value silently:
 * read `useRichTextEditor().ready` to hold back the submit button. It has no native validation,
 * so validate `required` in your schema or your form library.
 */
export function RichTextEditorInput({
  name,
  form,
  'data-slot': dataSlot = 'rich-text-editor-input',
}: RichTextEditorInputProps) {
  const { value, ready, disabled, reset } = useRichTextEditorContext();
  const inputRef = useRef<HTMLInputElement>(null);
  const handleReset = useEffectEvent((event: Event) => {
    // The owner is read when the event arrives, so a form that was added, replaced or given a
    // new `form` id after mount still works. The window listener runs last: it sees `preventDefault`.
    const owner = inputRef.current?.form;
    if (!owner || event.target !== owner || event.defaultPrevented) return;
    reset();
  });
  useEffect(() => {
    const listener = (event: Event) => handleReset(event);
    window.addEventListener('reset', listener);
    return () => window.removeEventListener('reset', listener);
  }, []);

  if (!ready) return null;
  return (
    <input
      ref={inputRef}
      type="hidden"
      name={name}
      form={form}
      value={value}
      disabled={disabled}
      data-slot={dataSlot}
    />
  );
}
