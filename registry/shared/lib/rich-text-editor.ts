import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

/**
 * The document formats and behaviors a rich text editor supports. They are fixed when the editor
 * is created, because Tiptap builds its schema and keymaps once. Paragraphs and text are always on.
 */
export const RICH_TEXT_FEATURES = [
  'bold',
  'italic',
  'underline',
  'strike',
  'code',
  'history',
] as const;

export type RichTextFeature = (typeof RICH_TEXT_FEATURES)[number];

/** The actions a toolbar part can run. Each one needs a feature. */
export type RichTextAction = 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'undo' | 'redo';

export const RICH_TEXT_ACTION_FEATURE: Record<RichTextAction, RichTextFeature> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strike',
  code: 'code',
  undo: 'history',
  redo: 'history',
};

/** Strings that no part renders from its own children. Every one can be replaced on the root. */
export type RichTextEditorLabels = {
  /** Name of the toolbar. */
  toolbar: string;
  /** Name of the editable area when the app gives it neither `aria-label` nor `aria-labelledby`. */
  editor: string;
  /** Visible text of the shell shown until the editor is ready. */
  loading: string;
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  code: string;
  undo: string;
  redo: string;
};

export const DEFAULT_RICH_TEXT_EDITOR_LABELS: RichTextEditorLabels = {
  toolbar: 'Text formatting',
  editor: 'Rich text editor',
  loading: 'Loading editor…',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  code: 'Code',
  undo: 'Undo',
  redo: 'Redo',
};

const featureSet = new Set<string>(RICH_TEXT_FEATURES);

/**
 * The supported features in a fixed order with duplicates and unknown names removed. A new array
 * with the same features, in any order, gives the same list.
 */
export function normalizeRichTextFeatures(features: readonly string[] | undefined) {
  const selected = new Set(features ?? []);
  return RICH_TEXT_FEATURES.filter((feature) => selected.has(feature));
}

/** The names in `features` that are not a known feature. Used for a development warning. */
export function unknownRichTextFeatures(features: readonly string[] | undefined) {
  return (features ?? []).filter((feature) => !featureSet.has(feature));
}

/**
 * True when the document has no visible content: no text other than whitespace and no leaf node.
 * It reads the document, not its serialized HTML, so empty paragraphs count as empty.
 */
export function isRichTextDocEmpty(doc: ProseMirrorNode) {
  let empty = true;
  doc.descendants((node) => {
    if (!empty) return false;
    if (node.isText) {
      if (/\S/.test(node.text ?? '')) empty = false;
    } else if (node.isLeaf) {
      empty = false;
    }
    return empty;
  });
  return empty;
}

type Shortcut = { key: string; shift?: boolean };

/** The binding each extension registers, as `Mod` plus these keys. */
const SHORTCUTS: Record<RichTextAction, Shortcut> = {
  bold: { key: 'B' },
  italic: { key: 'I' },
  underline: { key: 'U' },
  strike: { key: 'S', shift: true },
  code: { key: 'E' },
  undo: { key: 'Z' },
  redo: { key: 'Z', shift: true },
};

/** The keys to show for an action, such as `['Ctrl', 'Shift', 'S']` or `['⌘', '⇧', 'S']`. */
export function richTextShortcutKeys(action: RichTextAction, isMac: boolean) {
  const { key, shift } = SHORTCUTS[action];
  return isMac ? ['⌘', ...(shift ? ['⇧'] : []), key] : ['Ctrl', ...(shift ? ['Shift'] : []), key];
}

/** The `aria-keyshortcuts` value for an action: `Control` or `Meta`, never `Mod`. */
export function richTextAriaKeyShortcuts(action: RichTextAction, isMac: boolean) {
  const { key, shift } = SHORTCUTS[action];
  return [isMac ? 'Meta' : 'Control', ...(shift ? ['Shift'] : []), key].join('+');
}
