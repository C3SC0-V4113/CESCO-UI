'use client';

import {
  createDocument,
  Extension,
  Mark,
  mergeAttributes,
  type Editor,
  type Extensions,
} from '@tiptap/core';
import { Blockquote } from '@tiptap/extension-blockquote';
import { Bold } from '@tiptap/extension-bold';
import { BubbleMenuPlugin, type BubbleMenuView } from '@tiptap/extension-bubble-menu';
import { CharacterCount } from '@tiptap/extension-character-count';
import { Code } from '@tiptap/extension-code';
import { Document } from '@tiptap/extension-document';
import { Heading } from '@tiptap/extension-heading';
import { Italic } from '@tiptap/extension-italic';
import { BulletList } from '@tiptap/extension-list/bullet-list';
import { ListItem } from '@tiptap/extension-list/item';
import { OrderedList } from '@tiptap/extension-list/ordered-list';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Strike } from '@tiptap/extension-strike';
import { Text } from '@tiptap/extension-text';
import { Underline } from '@tiptap/extension-underline';
import { UndoRedo } from '@tiptap/extensions';
import { redo, undo } from '@tiptap/pm/history';
import { EditorState, Plugin, PluginKey, Selection, type Transaction } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { cn } from 'cn';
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
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import {
  DEFAULT_RICH_TEXT_EDITOR_LABELS,
  RICH_TEXT_ACTION_FEATURE,
  countRichTextWords,
  isRichTextDocEmpty,
  normalizeRichTextFeatures,
  richTextCountLevel,
  richTextGraphemeBoundary,
  isAllowedRichTextUri,
  normalizeRichTextLinkInput,
  richTextActionSlot,
  richTextAriaKeyShortcuts,
  richTextShortcutKeys,
  unknownRichTextFeatures,
  type RichTextAction,
  type RichTextCountInfo,
  type RichTextCountLevel,
  type RichTextCountMode,
  type RichTextEditorLabels,
  type RichTextFeature,
} from '../lib/rich-text-editor';

import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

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
   * The formats and behaviors the document supports. Every supported feature by default, like a
   * starter kit: the toolbar parts only decide which buttons show. Pass a list to restrict the
   * schema, for example `['bold', 'italic']` for a comments field, and pasted or loaded HTML
   * outside it is cleaned. Fixed while the editor lives: a new array with the same features, in
   * any order, changes nothing, and a different set remounts the editor, which resets the
   * selection and the undo history.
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

/** What the count part asks the editor to enforce. */
export type CountConfig = { limit: number | null; mode: RichTextCountMode };

const NO_COUNT_CONFIG: CountConfig = { limit: null, mode: 'characters' };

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
  /**
   * Registers what Mod+K runs. Returns the cleanup. Only the link part uses it. A link inside the
   * bubble menu registers as `bubble`, and is tried after the others.
   */
  registerLinkOpener: (open: () => boolean, bubble?: boolean) => () => void;
  /** Registers what Alt+F10 runs: move focus into the bubble menu. Returns the cleanup. */
  registerBubbleFocus: (focus: () => boolean) => () => void;
  /** True while a bubble menu is mounted, so the textbox can announce the shortcut. */
  hasBubbleMenu: boolean;
  /** The part that counts tells the editor what to enforce. Pass null when it goes away. */
  setCountConfig: (config: CountConfig | null) => void;
  /** Marks this editor's own link popover, which is portaled out of the root. */
  popoverOwner: string;
};

const RichTextEditorContext = createContext<RichTextEditorContextValue | null>(null);

/** Provided by the bubble menu to the parts inside it. */
type RichTextBubbleContextValue = { visible: boolean };
const RichTextBubbleContext = createContext<RichTextBubbleContextValue | null>(null);

/** The state of the root, for the parts. Throws outside a `RichTextEditorRoot`. */
export function useRichTextEditorContext() {
  const context = useContext(RichTextEditorContext);
  if (!context) {
    throw new Error('Rich text editor parts must be rendered inside RichTextEditorRoot.');
  }
  return context;
}

// A list item holds one paragraph and the lists do not nest, so Tab is never taken by the editor
// and always moves focus on. Enter splits the item; Enter on an empty item leaves the list.
const FlatListItem = ListItem.extend({
  content: 'paragraph',
  addKeyboardShortcuts() {
    return { Enter: () => this.editor.commands.splitListItem(this.name) };
  },
});

const LINK_REL = 'noopener noreferrer nofollow';

// A small link mark of our own instead of `@tiptap/extension-link`: that package brings linkify
// (autolink and paste rules, about 10 KB gzipped) and we use none of it. A link exists only when
// the user applies one in the popover. Clicking never navigates, nothing is linked on typing or
// paste, and every address must pass the protocol allow-list, also when it comes from loaded or
// pasted HTML, where a disallowed link keeps its text and loses the mark. Only `href` is read from
// HTML; `target`, `rel` and `class` are ignored and every link is written with the same `rel`.
const SafeLink = Mark.create({
  name: 'link',
  priority: 1000,
  inclusive: false,
  addAttributes() {
    return { href: { default: null } };
  },
  parseHTML() {
    return [
      {
        tag: 'a[href]',
        getAttrs: (node) => {
          const href = (node as HTMLElement).getAttribute('href');
          return isAllowedRichTextUri(href) ? { href } : false;
        },
      },
    ];
  },
  addStorage() {
    return { inert: false };
  },
  // The editor view shows a link as plain text while the field is disabled: no address, so nothing
  // to focus or follow. The document and the stored HTML keep the address.
  addMarkView() {
    const storage = this.storage;
    return ({ HTMLAttributes }) => {
      const dom = document.createElement('a');
      const href = HTMLAttributes.href;
      if (!storage.inert && isAllowedRichTextUri(href)) dom.setAttribute('href', href);
      dom.setAttribute('rel', LINK_REL);
      return { dom, contentDOM: dom };
    };
  },
  renderHTML({ HTMLAttributes }) {
    const href = HTMLAttributes.href;
    return [
      'a',
      mergeAttributes({ rel: LINK_REL }, { href: isAllowedRichTextUri(href) ? href : '' }),
      0,
    ];
  },
});

type CountStorage = {
  characters: (options?: { node?: ProseMirrorNode }) => number;
  words: (options?: { node?: ProseMirrorNode }) => number;
};

// What `characters` measures before the mode changes it, kept per storage object.
const characterMeasure = new WeakMap<object, CountStorage['characters']>();

// The extension reads its limit once, when the editor is created, and the limit belongs to the
// count part, which mounts later and may change. The limit the extension sees never changes: it is
// this baseline. What changes is the measure it compares with the baseline, which is shifted by
// `baseline - limit`. Every comparison the extension makes (under the limit, how far over it, the
// text a paste must lose) depends only on the difference between a size and the limit, so the
// shifted measure gives exactly the behavior of the real limit.
const COUNT_BASELINE = 1_000_000_000;

// The unit the count part chose, kept per storage object like the measure.
const countModes = new WeakMap<object, RichTextCountMode>();

function countStorage(editor: Editor) {
  return editor.storage.characterCount as CountStorage | undefined;
}

/**
 * Whether the extension's own rule would refuse a change that is not a paste: the new document is
 * over the limit and it is not a plain shortening of one that was already over.
 */
function exceedsLimit(editor: Editor, before: ProseMirrorNode, after: ProseMirrorNode) {
  const storage = countStorage(editor);
  if (!storage) return false;
  const next = storage.characters({ node: after });
  if (next <= COUNT_BASELINE) return false;
  const previous = storage.characters({ node: before });
  return !(previous > COUNT_BASELINE && next <= previous);
}

/**
 * Cuts the end of a pasted range by `over` units of text, never inside a grapheme cluster, also
 * when the cluster spans text nodes with different marks. The extension cuts by document position
 * instead, which splits a surrogate pair and, across blocks, counts the block boundaries as text.
 * Blocks that start before `origin` are never removed whole.
 */
function cutPastedText(tr: Transaction, over: number, origin?: number) {
  const end = tr.selection.$head.pos;
  const texts: { pos: number; text: string }[] = [];
  tr.doc.nodesBetween(0, end, (node, pos) => {
    if (node.isText) texts.push({ pos, text: (node.text ?? '').slice(0, Math.max(0, end - pos)) });
  });
  const first = origin ?? (tr.steps[0] as { from?: number } | undefined)?.from ?? 0;
  let remaining = over;
  let from = end;
  for (let index = texts.length - 1; index >= 0 && remaining > 0; index -= 1) {
    const { pos, text } = texts[index]!;
    if (remaining >= text.length) {
      from = pos;
      remaining -= text.length;
    } else {
      from = pos + text.length - remaining;
      remaining = 0;
    }
  }
  if (from >= end) return;
  // The cut lands on a boundary of the text of the whole block, so a cluster made of nodes with
  // different marks (a bold emoji and its plain skin tone) stays whole. It never reaches back into
  // text that was there before the paste.
  const $cut = tr.doc.resolve(from);
  if ($cut.parent.isTextblock) {
    const before = $cut.parent.textBetween(0, $cut.parentOffset, undefined, '\ufffc');
    const after = $cut.parent.textBetween(
      $cut.parentOffset,
      $cut.parent.content.size,
      undefined,
      '\ufffc'
    );
    const boundary = richTextGraphemeBoundary(before + after, before.length);
    const moved = from - (before.length - boundary);
    if (boundary < before.length && moved >= first) from = moved;
  }
  // Blocks the paste created are removed whole: a range that ends inside one leaves it empty. A
  // block that was already there (the paragraph the paste started in) keeps its place.
  const $from = tr.doc.resolve(from);
  const $end = tr.doc.resolve(end);
  const start = $from.parentOffset === 0 && $from.depth > 0 && $from.before() >= first;
  const stop =
    $end.parentOffset === $end.parent.content.size && $end.depth > 0 && $end.before() >= first;
  tr.deleteRange(start ? $from.before() : from, stop ? $end.after() : end);
}

/**
 * Decides what a paste that crosses the limit becomes, before the count extension sees it. In
 * words it is refused whole: a cut by position keeps a word fragment that depends on its length.
 * In characters it is cut at the limit between whole characters. A document that was already over
 * the limit is left to the extension.
 */
const PasteWithinLimit = Extension.create({
  name: 'pasteWithinLimit',
  // Its filter must run before the count extension's, which would cut the paste by position. Tiptap
  // orders the plugins of the higher priority first.
  priority: 1000,
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey('richTextPasteWithinLimit'),
        filterTransaction: (tr, state) => {
          if (!tr.docChanged || !tr.getMeta('paste')) return true;
          const storage = countStorage(editor);
          if (!storage) return true;
          const size = storage.characters({ node: tr.doc });
          if (size <= COUNT_BASELINE) return true;
          if (storage.characters({ node: state.doc }) > COUNT_BASELINE) return true;
          if (countModes.get(storage) === 'words') return false;
          cutPastedText(tr, size - COUNT_BASELINE);
          return storage.characters({ node: tr.doc }) <= COUNT_BASELINE;
        },
      }),
      compositionWithinLimit(editor),
    ];
  },
});

/**
 * An IME composition is not cut step by step: every preedit step would be refused at the limit and
 * the letter typed before the conversion (the Latin `k` of か) would stay. The limit is applied
 * once the composition has ended, to the text it produced: in characters the end is cut, in words
 * the composed text is dropped. A document that was already over the limit is left alone.
 */
function compositionWithinLimit(editor: Editor) {
  let startedAt: number | null = null;
  return new Plugin({
    key: new PluginKey('richTextCompositionWithinLimit'),
    props: {
      handleDOMEvents: {
        compositionstart: (view) => {
          const storage = countStorage(editor);
          const over = storage
            ? storage.characters({ node: view.state.doc }) > COUNT_BASELINE
            : true;
          startedAt = over ? null : view.state.selection.from;
          return false;
        },
        compositionend: (view) => {
          const from = startedAt;
          startedAt = null;
          if (from === null) return false;
          // The view reads the composed text a moment after the event, once it has settled.
          setTimeout(() => {
            if (editor.isDestroyed || view.composing) return;
            const storage = countStorage(editor);
            if (!storage) return;
            const size = storage.characters({ node: view.state.doc });
            if (size <= COUNT_BASELINE) return;
            const tr = view.state.tr;
            const head = tr.selection.$head.pos;
            if (countModes.get(storage) !== 'words') {
              cutPastedText(tr, size - COUNT_BASELINE, Number.POSITIVE_INFINITY);
            }
            if (storage.characters({ node: tr.doc }) > COUNT_BASELINE && from < head) {
              tr.delete(from, head);
            }
            if (tr.docChanged) view.dispatch(tr);
          }, 50);
          return false;
        },
      },
    },
  });
}

const refusedByLimit = new WeakSet<Editor>();

/**
 * Undo and redo that answer for what they will do. A change of the limit after the history was
 * written can make an entry refuse to apply, and the command would report success while the
 * extension rejected it. Here that entry is not offered, and its shortcut is still handled so
 * the browser does not run its own undo on top.
 */
const UndoRedoWithinLimit = UndoRedo.extend({
  addCommands() {
    const editor = this.editor;
    const guarded =
      (step: typeof undo) =>
      ({ state, dispatch }: { state: EditorState; dispatch?: (tr: Transaction) => void }) => {
        // A dry run on the editor's own state: the state a command receives shares one
        // transaction with the rest of its chain, which a trial must not touch.
        let proposed = null as Transaction | null;
        if (!step(editor.state, (tr) => (proposed = tr))) return false;
        if (proposed && exceedsLimit(editor, editor.state.doc, proposed.doc)) {
          refusedByLimit.add(editor);
          return false;
        }
        return step(state, dispatch);
      };
    return { undo: () => guarded(undo), redo: () => guarded(redo) };
  },
  addKeyboardShortcuts() {
    const editor = this.editor;
    const shortcuts = this.parent?.() ?? {};
    return Object.fromEntries(
      Object.entries(shortcuts).map(([key, run]) => [
        key,
        () => {
          refusedByLimit.delete(editor);
          return run({ editor }) || refusedByLimit.has(editor);
        },
      ])
    );
  },
});

const FEATURE_EXTENSIONS: Record<RichTextFeature, Extensions> = {
  bold: [Bold],
  italic: [Italic],
  underline: [Underline],
  strike: [Strike],
  code: [Code],
  history: [UndoRedoWithinLimit],
  bulletList: [BulletList, FlatListItem],
  orderedList: [OrderedList, FlatListItem],
  blockquote: [Blockquote],
  heading: [Heading.configure({ levels: [1, 2, 3] })],
  link: [SafeLink],
  // Created for each editor in `createExtensions`: its options hold that editor's limit.
  characterCount: [],
};

function createExtensions(features: readonly RichTextFeature[]): Extensions {
  const extensions: Extensions = [Document, Paragraph, Text];
  // The list item is shared by both lists and must be added once.
  for (const extension of new Set(features.flatMap((feature) => FEATURE_EXTENSIONS[feature]))) {
    extensions.push(extension);
  }
  // The extension enforces the limit. The count part decides the limit after the editor exists, so
  // the extension gets a baseline and `applyCountConfig` does the rest. A document that is already
  // over the limit is never trimmed: it can only be shortened.
  if (features.includes('characterCount')) {
    extensions.push(
      PasteWithinLimit,
      CharacterCount.configure({
        limit: COUNT_BASELINE,
        autoTrim: false,
        wordCounter: countRichTextWords,
      })
    );
  }
  return extensions;
}

/**
 * Tells the extension what to enforce. In words mode the measure is the word count, and no limit
 * leaves the measure unshifted, so nothing is ever refused.
 */
function applyCountConfig(editor: Editor, config: CountConfig) {
  if (editor.isDestroyed) return;
  const storage = editor.storage.characterCount as CountStorage | undefined;
  if (!storage) return;
  const original = characterMeasure.get(storage) ?? storage.characters;
  characterMeasure.set(storage, original);
  countModes.set(storage, config.mode);
  const limit = config.limit !== null && config.limit > 0 ? config.limit : null;
  const shift = limit === null ? 0 : COUNT_BASELINE - limit;
  storage.characters = (options) => {
    const measure = config.mode === 'words' ? storage.words(options) : original(options);
    // The extension asks about a candidate document when it filters a transaction. During an IME
    // composition it is told the document fits, and the limit is applied when the composition ends.
    const composing = !!options?.node && !editor.isDestroyed && editor.view.composing;
    return composing ? measure : measure + shift;
  };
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

/** Rebuilds the link views, without an address while `inert`. The views change only on a change. */
function showLinksInert(editor: Editor, inert: boolean) {
  if (editor.isDestroyed) return;
  const storage = (editor.storage as unknown as Record<string, { inert: boolean } | undefined>)
    .link;
  if (!storage || storage.inert === inert) return;
  storage.inert = inert;
  editor.createNodeViews();
}

/** Marks a portaled link popover. Its value names the editor that owns it. */
const POPOVER_SELECTOR = '[data-rich-text-editor-popover]';
/** Also marks a popover that traps focus, so a press outside it never leaves the widget. */
const MODAL_ATTRIBUTE = 'data-rich-text-editor-modal';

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
  const popoverOwner = useId();
  // Mod+K tries the link parts of the toolbar first, then the one in the bubble menu.
  const linkOpeners = useRef<{ open: () => boolean; bubble: boolean }[]>([]);
  const bubbleFocus = useRef<(() => boolean) | null>(null);
  const [countConfig, setCountConfig] = useState<CountConfig>(NO_COUNT_CONFIG);
  const editorProps = useMemo(
    () => ({
      attributes: contentAttributes,
      handleKeyDown: (_view: unknown, event: globalThis.KeyboardEvent) => {
        // Alt+F10 moves focus into the bubble menu while it is shown over a selection. Otherwise
        // the key is left to the browser.
        if (
          event.key === 'F10' &&
          event.altKey &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey
        ) {
          if (!bubbleFocus.current?.()) return false;
          event.preventDefault();
          return true;
        }
        // Mod+K opens the link popover, only while a link part is mounted to receive it.
        const isMac = /Mac|iP(hone|[oa]d)/.test(navigator.platform);
        const mod = isMac ? event.metaKey : event.ctrlKey;
        if (!mod || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'k') return false;
        const openers = [
          ...linkOpeners.current.filter((entry) => !entry.bubble),
          ...linkOpeners.current.filter((entry) => entry.bubble),
        ];
        // While no popover can open (read-only, disabled), the browser keeps the shortcut.
        if (!openers.some((entry) => entry.open())) return false;
        event.preventDefault();
        return true;
      },
    }),
    [contentAttributes]
  );
  const registerLinkOpener = useCallback((open: () => boolean, bubble = false) => {
    const entry = { open, bubble };
    linkOpeners.current.push(entry);
    return () => {
      linkOpeners.current = linkOpeners.current.filter((candidate) => candidate !== entry);
    };
  }, []);
  const [hasBubbleMenu, setHasBubbleMenu] = useState(false);
  const registerBubbleFocus = useCallback((focusBubble: () => boolean) => {
    bubbleFocus.current = focusBubble;
    setHasBubbleMenu(true);
    return () => {
      if (bubbleFocus.current !== focusBubble) return;
      bubbleFocus.current = null;
      setHasBubbleMenu(false);
    };
  }, []);
  const updateCountConfig = useCallback((config: CountConfig | null) => {
    const next = config ?? NO_COUNT_CONFIG;
    setCountConfig((current) =>
      current.limit === next.limit && current.mode === next.mode ? current : next
    );
  }, []);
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

  // The limit and the unit the count part asked for. They reach the extension of this editor.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    applyCountConfig(editor, countConfig);
    // What undo and redo can do depends on the limit, so every subscriber reads the editor again.
    editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
  }, [editor, countConfig]);

  // A disabled editor shows its links as plain text, so none is focusable or followable.
  useEffect(() => {
    if (editor) showLinksInert(editor, !!disabled);
  }, [editor, disabled]);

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

  const hasFocus = useRef(false);
  const blurFrame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(blurFrame.current), []);
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    // This editor's own popover is portaled out of the root, but it is part of the widget. Another
    // editor's popover is not.
    const owned = (node: EventTarget | null) =>
      node instanceof Element &&
      node.closest(`[data-rich-text-editor-popover="${popoverOwner}"]`) !== null;
    if (rootRef.current?.contains(event.relatedTarget) || owned(event.relatedTarget)) return;
    // A control that unmounts while focused (the closing popover) can report its blur twice.
    if (!hasFocus.current) return;
    if (event.relatedTarget === null && event.target instanceof Element && owned(event.target)) {
      // The field may be going away because the editor was locked, or a press outside a modal
      // popover blurred it. Focus is handed back once the popover is gone, in the next frame, so
      // decide a frame after that, from where focus actually is. A modal parks it on the body
      // meanwhile, which is still pending.
      const modal = event.target.closest(`[${MODAL_ATTRIBUTE}]`) !== null;
      cancelAnimationFrame(blurFrame.current);
      blurFrame.current = requestAnimationFrame(() => {
        blurFrame.current = requestAnimationFrame(() => {
          if (!hasFocus.current) return;
          const active = document.activeElement;
          if (rootRef.current?.contains(active) || owned(active)) return;
          if (modal && active === document.body) return;
          hasFocus.current = false;
          onBlur?.(event);
        });
      });
      return;
    }
    hasFocus.current = false;
    onBlur?.(event);
  };
  const handleFocus = () => {
    hasFocus.current = true;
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
      registerLinkOpener,
      registerBubbleFocus,
      hasBubbleMenu,
      setCountConfig: updateCountConfig,
      popoverOwner,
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
      registerLinkOpener,
      registerBubbleFocus,
      hasBubbleMenu,
      updateCountConfig,
      popoverOwner,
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
        onFocus={handleFocus}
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
  bulletList: false,
  orderedList: false,
  blockquote: false,
  heading1: false,
  heading2: false,
  heading3: false,
};

/** Whether the format of a toggle action is on at the selection. */
function isActionActive(editor: Editor, action: RichTextAction) {
  switch (action) {
    case 'bold':
    case 'italic':
    case 'underline':
    case 'strike':
    case 'code':
    case 'bulletList':
    case 'orderedList':
    case 'blockquote':
      return editor.isActive(action);
    case 'heading1':
      return editor.isActive('heading', { level: 1 });
    case 'heading2':
      return editor.isActive('heading', { level: 2 });
    case 'heading3':
      return editor.isActive('heading', { level: 3 });
    case 'undo':
    case 'redo':
      return false;
  }
}

function readActive(editor: Editor, features: readonly RichTextFeature[]) {
  const active = { ...NO_ACTIONS };
  const enabled = new Set(features);
  for (const action of Object.keys(NO_ACTIONS) as RichTextAction[]) {
    if (enabled.has(RICH_TEXT_ACTION_FEATURE[action]))
      active[action] = isActionActive(editor, action);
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
    case 'bulletList':
      return chain.toggleBulletList().run();
    case 'orderedList':
      return chain.toggleOrderedList().run();
    case 'blockquote':
      return chain.toggleBlockquote().run();
    case 'heading1':
      return chain.toggleHeading({ level: 1 }).run();
    case 'heading2':
      return chain.toggleHeading({ level: 2 }).run();
    case 'heading3':
      return chain.toggleHeading({ level: 3 }).run();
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
      (isToggleAction(action) || (state?.can[action] ?? false)),
    run,
    focus: context.focus,
    getText: () => (editor && !editor.isDestroyed ? editor.getText() : ''),
  };
}

function isToggleAction(action: RichTextAction) {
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
  /** True for every action but Undo and Redo: toggle buttons with `aria-pressed`. */
  isToggle: boolean;
  /** The `data-slot` of the button. */
  slot: string;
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
  const isToggle = isToggleAction(action);
  const isMac = usePlatformIsMac();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && !supported) {
      console.warn(
        `The ${action} action needs the "${feature}" feature. Add it to the features of RichTextEditorRoot, or omit the list to enable all.`
      );
    }
  }, [supported, action, feature]);

  const state = useEditorState<{ pressed: boolean; canRun: boolean } | null>({
    editor,
    selector: ({ editor: current }) => {
      if (!current || !supported) return null;
      return {
        pressed: isToggle ? isActionActive(current, action) : false,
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
    slot: richTextActionSlot(action),
    pressed: state?.pressed ?? false,
    disabled: !ready || !editable || !(state?.canRun ?? false),
    shortcutKeys: isMac === null ? null : richTextShortcutKeys(action, isMac),
    ariaKeyShortcuts: isMac === null ? undefined : richTextAriaKeyShortcuts(action, isMac),
    run,
  };
}

/** What the link button and its popover need, shared by every base. */
export type RichTextLinkState = {
  /** False when the root does not have the `link` feature. The part should render nothing. */
  supported: boolean;
  label: string;
  /** True when the selection is inside a link. */
  active: boolean;
  disabled: BooleanProp;
  shortcutKeys: string[] | null;
  ariaKeyShortcuts: string | undefined;
  open: boolean;
  /** Pass to the popover. Closing moves focus back to the text. */
  onOpenChange: (open: boolean) => void;
  /** Opens the popover for the current selection. */
  openPopover: () => boolean;
  /** Names this editor on its popover, as `data-rich-text-editor-popover`. */
  owner: string;
  /** The text of the URL field. */
  value: string;
  onValueChange: (value: string) => void;
  /** True after an apply with an empty address or a protocol that is not allowed. */
  invalid: boolean;
  /** Ids for the field: the input, and the error the input points to. */
  inputId: string;
  errorId: string;
  labels: Pick<RichTextEditorLabels, 'linkUrl' | 'linkApply' | 'linkRemove' | 'linkInvalid'>;
  /** True when there is a link to remove. */
  canRemove: boolean;
  apply: () => void;
  remove: () => void;
  /** Enter applies. Everything else stays inside the popover. */
  onInputKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  /**
   * Moves focus to the text now, not on the next frame. A popover that saves the focused element
   * when it opens and restores it on close can be made to restore the text instead.
   */
  focusTextNow: () => void;
  /** Keeps keys typed in the popover away from the toolbar that contains it. */
  onContentKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

/** The state and handlers of the link button and its popover. */
export function useRichTextLink(ariaLabel?: string): RichTextLinkState {
  const context = useRichTextEditorContext();
  const { editor, features, labels, editable, ready, registerLinkOpener } = context;
  // A link in the bubble menu can only open while the menu is shown: its button is not in the page.
  const bubble = useContext(RichTextBubbleContext);
  const inBubble = bubble !== null;
  const bubbleVisible = bubble?.visible ?? true;
  const supported = features.includes('link');
  const isMac = usePlatformIsMac();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();
  const errorId = useId();
  // The popover primitives focus their first control themselves, but not reliably when the button
  // that opened them has a tooltip. The field receives focus in the next frame, unless focus is
  // already inside the popover: a user who tabbed on early keeps the control they reached.
  const popoverOwner = context.popoverOwner;
  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      const inside =
        active !== null &&
        active.closest(`[data-rich-text-editor-popover="${popoverOwner}"]`) !== null &&
        active.id !== inputId;
      if (!inside) document.getElementById(inputId)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, inputId, popoverOwner]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && !supported) {
      console.warn(
        'The link action needs the "link" feature. Add it to the features of RichTextEditorRoot, or omit the list to enable all.'
      );
    }
  }, [supported]);

  const state = useEditorState<{ active: boolean; href: string } | null>({
    editor,
    selector: ({ editor: current }) => {
      if (!current || !supported) return null;
      const href = current.getAttributes('link').href;
      return { active: current.isActive('link'), href: typeof href === 'string' ? href : '' };
    },
  });
  const active = state?.active ?? false;
  const available = ready && editable && supported;

  const openPopover = () => {
    if (!available || !bubbleVisible || !editor || editor.isDestroyed) return false;
    // Read from the editor, not from the last render, so a shortcut that follows a selection
    // change at once still sees the link under the caret.
    const href = editor.getAttributes('link').href;
    setValue(typeof href === 'string' ? href : '');
    setInvalid(false);
    setOpen(true);
    return true;
  };
  // Mod+K reaches the latest render through a ref, so the registration never changes.
  const openRef = useRef(openPopover);
  useIsomorphicLayoutEffect(() => {
    openRef.current = openPopover;
  });
  useEffect(() => {
    if (!supported) return undefined;
    return registerLinkOpener(() => openRef.current(), inBubble);
  }, [supported, registerLinkOpener, inBubble]);

  const onOpenChange = (next: boolean) => {
    if (next) {
      openPopover();
      return;
    }
    // Focus is not touched here: Escape, Apply and Remove hand it to the text themselves, and an
    // outside press leaves it where the pointer put it.
    setOpen(false);
  };

  // Disabling or locking the editor, also from the parent, closes the dialog.
  if (open && !available) setOpen(false);
  // When that happens with focus in the dialog, focus goes to the text, so it is never left on
  // the page and the next Tab starts from the editor. A text that is not a tab stop takes it
  // through a temporary one, which goes away on blur. Focus the parent already moved elsewhere
  // stays there.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (available || !wasOpen.current || !editor || editor.isDestroyed) return undefined;
    // The editor reapplies its own attributes in this commit, so give them a frame to land and
    // look again before moving focus: it is only taken when it is still lost.
    requestAnimationFrame(() => {
      if (editor.isDestroyed) return;
      const active = document.activeElement;
      const lost =
        active === null ||
        active === document.body ||
        active.closest(`[data-rich-text-editor-popover="${context.popoverOwner}"]`) !== null;
      if (!lost) return;
      const text = editor.view.dom;
      if (!text.hasAttribute('tabindex')) {
        text.setAttribute('tabindex', '-1');
        text.addEventListener(
          'blur',
          () => {
            // The editor may have made it a tab stop since (read-only), which stays.
            if (text.getAttribute('tabindex') === '-1') text.removeAttribute('tabindex');
          },
          { once: true }
        );
      }
      text.focus({ preventScroll: true });
    });
    return undefined;
  }, [available, editor, context]);
  useEffect(() => {
    wasOpen.current = open;
  }, [open]);

  const apply = () => {
    if (!editor || editor.isDestroyed || !available) return;
    const result = normalizeRichTextLinkInput(value);
    if (!result.ok) {
      setInvalid(true);
      return;
    }
    const { href } = result;
    // Focus moves to the text first and at once, so the popover never sees its focused button unmount.
    editor.view.focus();
    // The address is unchanged: close without touching the document, so the value stays as it was.
    if (editor.isActive('link') && editor.getAttributes('link').href === href) {
      setOpen(false);
      return;
    }
    const chain = editor.chain();
    if (editor.isActive('link')) {
      chain.extendMarkRange('link').setMark('link', { href }).run();
    } else if (editor.state.selection.empty) {
      // Nothing is selected, so the address is also the text of the new link.
      chain
        .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
        .run();
    } else {
      chain.setMark('link', { href }).run();
    }
    setOpen(false);
  };

  const remove = () => {
    if (!editor || editor.isDestroyed || !available) return;
    editor.view.focus();
    editor.chain().extendMarkRange('link').unsetMark('link').run();
    setOpen(false);
  };

  return {
    supported,
    label: ariaLabel ?? labels.link,
    active,
    disabled: !available,
    shortcutKeys: isMac === null ? null : richTextShortcutKeys('link', isMac),
    ariaKeyShortcuts: isMac === null ? undefined : richTextAriaKeyShortcuts('link', isMac),
    open,
    onOpenChange,
    openPopover,
    owner: context.popoverOwner,
    value,
    onValueChange: (next) => {
      setValue(next);
      setInvalid(false);
    },
    invalid,
    inputId,
    errorId,
    labels,
    canRemove: active,
    apply,
    remove,
    onInputKeyDown: (event) => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
      event.preventDefault();
      apply();
    },
    focusTextNow: () => {
      if (editor && !editor.isDestroyed && editable) editor.view.focus();
    },
    // The popover is rendered inside the toolbar's React tree. Keys typed in its field must not
    // reach the toolbar, which would move focus between buttons or return it to the text.
    onContentKeyDown: (event) => {
      if (event.key !== 'Escape') {
        event.stopPropagation();
        return;
      }
      // Escape closes the popover and returns to the text, at once, before the popover closes.
      if (editor && !editor.isDestroyed && editable) editor.view.focus();
    },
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
    case 'bulletList':
      return (
        <IconPlaceholder
          lucide="ListIcon"
          tabler="IconList"
          hugeicons="LeftToRightListBulletIcon"
          phosphor="ListBulletsIcon"
          remixicon="RiListUnordered"
        />
      );
    case 'orderedList':
      return (
        <IconPlaceholder
          lucide="ListOrderedIcon"
          tabler="IconListNumbers"
          hugeicons="LeftToRightListNumberIcon"
          phosphor="ListNumbersIcon"
          remixicon="RiListOrdered"
        />
      );
    case 'blockquote':
      return (
        <IconPlaceholder
          lucide="QuoteIcon"
          tabler="IconBlockquote"
          hugeicons="QuoteDownIcon"
          phosphor="QuotesIcon"
          remixicon="RiDoubleQuotesL"
        />
      );
    case 'heading1':
      return (
        <IconPlaceholder
          lucide="Heading1Icon"
          tabler="IconH1"
          hugeicons="Heading01Icon"
          phosphor="TextHOneIcon"
          remixicon="RiH1"
        />
      );
    case 'heading2':
      return (
        <IconPlaceholder
          lucide="Heading2Icon"
          tabler="IconH2"
          hugeicons="Heading02Icon"
          phosphor="TextHTwoIcon"
          remixicon="RiH2"
        />
      );
    case 'heading3':
      return (
        <IconPlaceholder
          lucide="Heading3Icon"
          tabler="IconH3"
          hugeicons="Heading03Icon"
          phosphor="TextHThreeIcon"
          remixicon="RiH3"
        />
      );
  }
}

/** The default icon of the link button. */
export function RichTextLinkIcon() {
  return (
    <IconPlaceholder
      lucide="LinkIcon"
      tabler="IconLink"
      hugeicons="Link01Icon"
      phosphor="LinkIcon"
      remixicon="RiLink"
    />
  );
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
      // The link popover is rendered inside the toolbar's React tree. It handles its own Escape.
      if (event.target instanceof Element && event.target.closest(POPOVER_SELECTOR)) return;
      event.preventDefault();
      focus();
    },
  };
}

/** The element, state and handlers of the bubble menu, shared by every base. */
export type RichTextBubbleState = {
  /** Where the menu renders, through a portal. Null until the editor exists. */
  container: HTMLElement | null;
  /** True while the menu is shown over a selection. */
  visible: boolean;
  /** Name of the toolbar. Defaults to `labels.bubbleMenu`. */
  label: string;
  /** Value for `aria-keyshortcuts` of the toolbar: the shortcut that moves focus into it. */
  keyShortcuts: string;
  value: RichTextBubbleContextValue;
};

const BUBBLE_FOCUS_SHORTCUT = 'Alt+F10';

/**
 * A floating toolbar over a text selection, positioned by Tiptap's bubble menu plugin. The plugin
 * moves one element in and out of the page; the parts render into it through a portal, so their
 * state survives. Nothing here moves focus by itself: a user who is typing or selecting keeps the
 * caret. Alt+F10 moves focus into the menu, and Escape returns it to the text.
 */
export function useRichTextBubbleMenu(ariaLabel?: string): RichTextBubbleState {
  const context = useRichTextEditorContext();
  const { editor, editable, popoverOwner, registerBubbleFocus, labels } = context;
  // The element is made on the client only. The server renders nothing for this part.
  // The plugin writes position and visibility styles through the CSSOM, never as markup, so a
  // strict style-src is fine. Everything else is a class.
  const [element] = useState<HTMLElement | null>(() => {
    if (typeof document === 'undefined') return null;
    const created = document.createElement('div');
    created.className = 'z-50';
    created.dataset.slot = 'rich-text-editor-bubble-menu-frame';
    created.style.visibility = 'hidden';
    created.style.position = 'absolute';
    return created;
  });
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);
  const handle = useRef<{ key: PluginKey; view: BubbleMenuView | null } | null>(null);
  // The request to move focus into the menu, while it waits for the menu's parts to mount. It is
  // dropped when the menu goes away, the text loses focus or the menu unmounts, so a later menu
  // never answers a request made for another one.
  const cancelFocusRequest = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!editor || editor.isDestroyed || !element) return undefined;
    const key = new PluginKey('richTextBubbleMenu');
    const state: { key: PluginKey; view: BubbleMenuView | null } = { key, view: null };
    handle.current = state;
    const owned = (node: EventTarget | null) =>
      node instanceof Element &&
      node.closest(`[data-rich-text-editor-popover="${popoverOwner}"]`) !== null;
    const base = BubbleMenuPlugin({
      pluginKey: key,
      editor,
      element,
      updateDelay: 100,
      shouldShow: ({ view, state: editorState, from, to }) => {
        if (editorState.selection.empty || !editor.isEditable) return false;
        // A selection with no text, such as a run of empty paragraphs, has nothing to format.
        if (editorState.doc.textBetween(from, to).length === 0) return false;
        const active = document.activeElement;
        return view.hasFocus() || element.contains(active) || owned(active);
      },
      options: {
        placement: 'top',
        offset: 8,
        onShow: () => {
          visibleRef.current = true;
          setVisible(true);
        },
        onHide: () => {
          visibleRef.current = false;
          setVisible(false);
          cancelFocusRequest.current?.();
        },
      },
    });
    // The plugin is wrapped to keep a handle on its view, which exposes `preventHide`.
    const plugin = new Plugin({
      key,
      view: (view) => {
        const created = base.spec.view!(view) as BubbleMenuView;
        state.view = created;
        // The plugin makes its element a tab stop each time its view is created, which also
        // happens when the state is replaced (a new controlled value, a reset). Focus enters the
        // menu with Alt+F10, not with Tab.
        created.element.tabIndex = -1;
        return created;
      },
    });
    // Runs before the plugin's own blur handler, so it can keep the menu while focus moves into
    // this editor's link popover, which is portaled out of the page flow.
    const handleBlur = ({ event }: { event: globalThis.FocusEvent }) => {
      if (owned(event?.relatedTarget ?? null) && state.view) state.view.preventHide = true;
    };
    editor.on('blur', handleBlur);
    editor.registerPlugin(plugin);
    // A press that did not blur the editor (the default is prevented) must not leave `preventHide`
    // armed for a later, real blur.
    const handleMouseUp = () => {
      if (state.view) state.view.preventHide = false;
    };
    // A press on the menu keeps focus and the selection in the text. This listener is on the
    // element, and the link popover is portaled elsewhere, so its presses never reach it.
    const handleMouseDown = (event: globalThis.MouseEvent) => event.preventDefault();
    element.addEventListener('mousedown', handleMouseDown);
    element.addEventListener('mouseup', handleMouseUp);
    return () => {
      element.removeEventListener('mousedown', handleMouseDown);
      element.removeEventListener('mouseup', handleMouseUp);
      editor.off('blur', handleBlur);
      if (!editor.isDestroyed) editor.unregisterPlugin(key);
      element.remove();
      handle.current = null;
    };
  }, [editor, element, popoverOwner]);

  // While it is shown, the menu goes away once focus is somewhere outside the text, the menu and
  // this editor's link popover. Tiptap hides it when the text blurs, but not when focus leaves
  // the menu later, for example with Tab. Two frames, so a popover that hands focus on is waited for.
  useEffect(() => {
    if (!visible || !editor || !element) return undefined;
    let frame = 0;
    const check = () => {
      if (editor.isDestroyed || !handle.current) return;
      const active = document.activeElement;
      const inside =
        active !== null &&
        active !== document.body &&
        (editor.view.dom.contains(active) ||
          element.contains(active) ||
          active.closest(`[data-rich-text-editor-popover="${popoverOwner}"]`) !== null);
      if (!inside) editor.view.dispatch(editor.state.tr.setMeta(handle.current.key, 'hide'));
    };
    const handleFocusOut = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(check);
      });
    };
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      document.removeEventListener('focusout', handleFocusOut);
      cancelAnimationFrame(frame);
    };
  }, [visible, editor, element, popoverOwner]);

  // Escape inside the menu returns focus to the text. It is a native listener on the document,
  // registered before any tooltip's, because an open tooltip handles the same key first and stops
  // it, which would make the first Escape only close the tooltip.
  useEffect(() => {
    if (!visible || !element) return undefined;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || !(event.target instanceof Node)) return;
      if (!element.contains(event.target)) return;
      event.preventDefault();
      // Not the focus command: it repeats the focus a frame later, which would take it back from
      // the menu when it is opened again at once.
      if (editor && !editor.isDestroyed) editor.view.focus();
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [visible, element, editor]);

  // Locking the editor, also from the parent, takes the menu away: the plugin checks the selection
  // and the focus, not whether the field can still be edited.
  useEffect(() => {
    if (editable || !editor || editor.isDestroyed || !handle.current) return;
    editor.view.dispatch(editor.state.tr.setMeta(handle.current.key, 'hide'));
  }, [editable, editor]);

  useEffect(() => {
    if (!editor || !element) return undefined;
    const target = () => element.querySelector<HTMLElement>('button:not(:disabled)');
    let frame = 0;
    const cancel = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    cancelFocusRequest.current = cancel;
    // Whether the request still stands: the same editor, editable, with the text focused and a
    // selection that has text.
    const valid = () => {
      if (editor.isDestroyed || !editor.isEditable || !editor.view.hasFocus()) return false;
      const { selection, doc } = editor.state;
      return !selection.empty && doc.textBetween(selection.from, selection.to).length > 0;
    };
    const focusTarget = () => {
      const button = target();
      if (!button) return false;
      // Safari can report no related target when focus moves into the menu. The plugin would
      // read that as leaving the editor and hide the menu under the focus.
      const view = handle.current?.view;
      if (view) view.preventHide = true;
      button.focus();
      requestAnimationFrame(() => {
        if (view) view.preventHide = false;
      });
      return true;
    };
    // The parts mount a render after the menu is shown.
    const retry = (attempts: number) => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!valid() || focusTarget() || attempts === 0) return;
        retry(attempts - 1);
      });
    };
    editor.on('blur', cancel);
    const unregister = registerBubbleFocus(() => {
      const state = handle.current;
      if (!state || !valid()) return false;
      cancel();
      if (visibleRef.current) {
        // A menu with nothing that can take focus leaves the key to the browser.
        return focusTarget();
      }
      // The menu follows the selection after a short delay. A key pressed right after selecting
      // does not wait for it: the menu is shown now and focus lands once its parts have mounted.
      editor.view.dispatch(editor.state.tr.setMeta(state.key, 'show'));
      editor.view.dispatch(editor.state.tr.setMeta(state.key, 'updatePosition'));
      retry(40);
      return true;
    });
    return () => {
      cancel();
      editor.off('blur', cancel);
      if (cancelFocusRequest.current === cancel) cancelFocusRequest.current = null;
      unregister();
    };
  }, [editor, element, registerBubbleFocus]);

  const value = useMemo(() => ({ visible }), [visible]);
  return {
    // The parts render only while the menu is in the page. Composite toolbars index their items
    // when they mount and ignore the ones that are not connected, so content rendered into a
    // detached element would never be reachable with the arrow keys.
    container: editor && visible ? element : null,
    visible,
    label: ariaLabel ?? labels.bubbleMenu,
    keyShortcuts: BUBBLE_FOCUS_SHORTCUT,
    value,
  };
}

/** Wraps the content of a bubble menu, so a link inside it knows whether the menu is shown. */
export function RichTextBubbleProvider({
  value,
  children,
}: {
  value: RichTextBubbleContextValue;
  children: ReactNode;
}) {
  return <RichTextBubbleContext.Provider value={value}>{children}</RichTextBubbleContext.Provider>;
}

/** What the count part reads from the editor. */
function readCounts(editor: Editor) {
  const storage = editor.storage.characterCount as CountStorage | undefined;
  if (!storage) return null;
  const characters = (characterMeasure.get(storage) ?? storage.characters)();
  return { characters, words: storage.words() };
}

/** What a custom count receives. */
export type RichTextCountRenderState = RichTextCountInfo & {
  characters: number;
  words: number;
  level: RichTextCountLevel;
};

export type RichTextEditorCharacterCountProps = {
  /**
   * The most the document may hold, enforced when typing and pasting through Tiptap's character
   * count extension. Pasted text over the limit is cut at the limit (characters) or refused
   * (words). A value the app sets is never cut: the document can only be shortened from there.
   */
  limit?: number;
  /** What is counted and limited. Characters are UTF-16 code units, like `maxlength`. */
  mode?: RichTextCountMode;
  /** Replaces the visible text. The announcements still come from `labels`. */
  children?: (state: RichTextCountRenderState) => ReactNode;
  className?: string;
  'data-slot'?: string;
};

const ANNOUNCE_DELAY = 500;

/**
 * The count of characters or words, with an optional limit. The visible text is plain; a separate
 * `role="status"` region announces once at 90% of the limit and once at the limit, after a short
 * pause, never per keystroke. Render it inside the root. The editor must have the
 * `characterCount` feature, which a root without a `features` list has.
 */
export function RichTextEditorCharacterCount({
  limit,
  mode = 'characters',
  children,
  className,
  'data-slot': dataSlot = 'rich-text-editor-character-count',
}: RichTextEditorCharacterCountProps) {
  const { editor, features, labels, setCountConfig } = useRichTextEditorContext();
  const supported = features.includes('characterCount');
  const normalizedLimit = limit !== undefined && limit > 0 ? Math.floor(limit) : null;

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && !supported) {
      console.warn(
        'RichTextEditorCharacterCount needs the "characterCount" feature. Add it to the features of RichTextEditorRoot, or omit the list to enable all.'
      );
    }
  }, [supported]);

  useEffect(() => {
    if (!supported) return undefined;
    setCountConfig({ limit: normalizedLimit, mode });
    return () => setCountConfig(null);
  }, [supported, normalizedLimit, mode, setCountConfig]);

  const counts = useEditorState<{ characters: number; words: number } | null>({
    editor,
    selector: ({ editor: current }) => (current && supported ? readCounts(current) : null),
  });
  const ready = counts !== null;
  const count = counts ? (mode === 'words' ? counts.words : counts.characters) : 0;
  const info: RichTextCountInfo = {
    count,
    limit: normalizedLimit,
    remaining: normalizedLimit === null ? null : Math.max(0, normalizedLimit - count),
    mode,
  };
  const level = richTextCountLevel(count, normalizedLimit);

  // The announcement follows the level, not the count: it changes when the count reaches 90% or the
  // limit, and goes away when it falls below 90%. What is already over a threshold when the editor
  // starts is not announced.
  const [announcement, setAnnouncement] = useState('');
  const announced = useRef<RichTextCountLevel | null>(null);
  const announce = useEffectEvent((next: RichTextCountLevel) =>
    next === 'full' ? labels.countAtLimit(info) : next === 'near' ? labels.countNearLimit(info) : ''
  );
  useEffect(() => {
    if (!ready) {
      announced.current = null;
      return undefined;
    }
    if (announced.current === null || announced.current === level) {
      announced.current = level;
      return undefined;
    }
    announced.current = level;
    const timer = setTimeout(() => setAnnouncement(announce(level)), ANNOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [ready, level]);

  if (!supported) return null;
  return (
    <div
      data-slot={dataSlot}
      data-level={ready ? level : undefined}
      className={cn(
        'flex min-h-7 items-center justify-end border-t border-input px-2.5 py-1 text-xs text-muted-foreground tabular-nums data-[level=full]:text-destructive data-[level=near]:text-foreground',
        className
      )}
    >
      <span data-slot="rich-text-editor-character-count-text">
        {ready
          ? children
            ? children({
                ...info,
                characters: counts.characters,
                words: counts.words,
                level,
              })
            : labels.count(info)
          : null}
      </span>
      <span role="status" data-slot="rich-text-editor-character-count-status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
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
    hasBubbleMenu,
    setContentAttributes,
  } = useRichTextEditorContext();
  const hintId = useId();
  const announceBubble = hasBubbleMenu && editable;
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
        'relative min-h-24 px-2.5 py-2 text-base break-words whitespace-break-spaces outline-none md:text-sm [font-variant-ligatures:none] [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_p]:m-0 [&_h1]:my-1 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:my-1 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:my-1 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_a[href]]:text-primary [&_a[href]]:underline [&_a[href]]:underline-offset-2',
    };
    if (id) next.id = id;
    if (ariaLabelledBy) next['aria-labelledby'] = ariaLabelledBy;
    if (ariaLabel) next['aria-label'] = ariaLabel;
    if (!hasName) next['aria-label'] = labels.editor;
    // The shortcut is announced from the text, where it works, and keeps the app's own description.
    const describedBy = [ariaDescribedBy, announceBubble ? hintId : undefined].filter(Boolean);
    if (describedBy.length > 0) next['aria-describedby'] = describedBy.join(' ');
    if (announceBubble) next['aria-keyshortcuts'] = BUBBLE_FOCUS_SHORTCUT;
    if (placeholder) next['aria-placeholder'] = placeholder;
    if (invalid) next['aria-invalid'] = 'true';
    if (required) next['aria-required'] = 'true';
    if (readOnly) {
      next['aria-readonly'] = 'true';
      // A read-only area is not editable, but it stays a stop for the keyboard and for selection.
      // A disabled one is not: it has no tab stop, and keeps its label, state and text.
      if (!disabled) next.tabindex = '0';
    }
    if (disabled) next['aria-disabled'] = 'true';
    return next;
  }, [
    id,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    announceBubble,
    hintId,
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
      {announceBubble ? (
        <span id={hintId} data-slot="rich-text-editor-bubble-hint" className="sr-only">
          {labels.bubbleMenuHint}
        </span>
      ) : null}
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
