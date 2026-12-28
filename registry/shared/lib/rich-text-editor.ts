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
  'bulletList',
  'orderedList',
  'blockquote',
  'heading',
  'link',
  'characterCount',
] as const;

export type RichTextFeature = (typeof RICH_TEXT_FEATURES)[number];

/** The actions a toolbar part can run. Each one needs a feature. The link has its own part. */
export type RichTextAction =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'undo'
  | 'redo'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'heading1'
  | 'heading2'
  | 'heading3';

export const RICH_TEXT_ACTION_FEATURE: Record<RichTextAction, RichTextFeature> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strike',
  code: 'code',
  undo: 'history',
  redo: 'history',
  bulletList: 'bulletList',
  orderedList: 'orderedList',
  blockquote: 'blockquote',
  heading1: 'heading',
  heading2: 'heading',
  heading3: 'heading',
};

/** What the character count measures. */
export type RichTextCountMode = 'characters' | 'words';

/** What a count label receives. `limit` and `remaining` are null while there is no limit. */
export type RichTextCountInfo = {
  count: number;
  limit: number | null;
  remaining: number | null;
  mode: RichTextCountMode;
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
  bulletList: string;
  orderedList: string;
  blockquote: string;
  heading1: string;
  heading2: string;
  heading3: string;
  /** Name of the button that opens the link popover. */
  link: string;
  /** Name of the URL field in the link popover. */
  linkUrl: string;
  /** Visible text of the button that applies the address. */
  linkApply: string;
  /** Visible text of the button that removes the link. */
  linkRemove: string;
  /** Error shown when the address is empty or its protocol is not allowed. */
  linkInvalid: string;
  /** Name of the floating toolbar that appears over a selection. */
  bubbleMenu: string;
  /**
   * Describes the editable area while a bubble menu is configured, so the shortcut that reaches
   * the menu can be found from the text. It is added to the app's own `aria-describedby`.
   */
  bubbleMenuHint: string;
  /** The visible count, for example `12 / 100 characters`. Plain text, never announced. */
  count: (info: RichTextCountInfo) => string;
  /** Announced once when the count reaches 90% of the limit. */
  countNearLimit: (info: RichTextCountInfo) => string;
  /** Announced once when the count reaches the limit. */
  countAtLimit: (info: RichTextCountInfo) => string;
};

function countUnit(mode: RichTextCountMode, amount: number) {
  if (mode === 'words') return amount === 1 ? 'word' : 'words';
  return amount === 1 ? 'character' : 'characters';
}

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
  bulletList: 'Bulleted list',
  orderedList: 'Numbered list',
  blockquote: 'Quote',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  link: 'Link',
  linkUrl: 'Link URL',
  linkApply: 'Apply',
  linkRemove: 'Remove link',
  linkInvalid: 'Enter an address that starts with http://, https:// or mailto:, or a plain domain.',
  bubbleMenu: 'Selection formatting',
  bubbleMenuHint: 'With text selected, Alt+F10 moves focus to the formatting menu.',
  count: ({ count, limit, mode }) =>
    limit === null
      ? `${count} ${countUnit(mode, count)}`
      : `${count} / ${limit} ${countUnit(mode, limit)}`,
  countNearLimit: ({ remaining, mode }) =>
    `${remaining ?? 0} ${countUnit(mode, remaining ?? 0)} remaining`,
  countAtLimit: ({ limit, mode }) =>
    `Limit of ${limit ?? 0} ${countUnit(mode, limit ?? 0)} reached`,
};

/** The share of the limit at which the count announces that the limit is near. */
export const RICH_TEXT_COUNT_NEAR = 0.9;

export type RichTextCountLevel = 'none' | 'near' | 'full';

/** Where the count stands against the limit: under 90%, from 90%, or at or over the limit. */
export function richTextCountLevel(count: number, limit: number | null): RichTextCountLevel {
  if (limit === null || limit <= 0) return 'none';
  if (count >= limit) return 'full';
  return count / limit >= RICH_TEXT_COUNT_NEAR ? 'near' : 'none';
}

const GRAPHEME_SEGMENTER =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

/** The largest index at or before `index` that does not split a surrogate pair. */
export function richTextCodePointBoundary(text: string, index: number) {
  if (index <= 0) return 0;
  if (index >= text.length) return text.length;
  const code = text.charCodeAt(index);
  const before = text.charCodeAt(index - 1);
  const splitsPair = code >= 0xdc00 && code <= 0xdfff && before >= 0xd800 && before <= 0xdbff;
  return splitsPair ? index - 1 : index;
}

/**
 * The largest index at or before `index` that does not fall inside a grapheme cluster, so a text
 * cut there never leaves half an emoji, a joined sequence or a base letter without its marks.
 * Without `Intl.Segmenter` it falls back to whole code points.
 */
export function richTextGraphemeBoundary(text: string, index: number) {
  if (index <= 0) return 0;
  if (index >= text.length) return text.length;
  if (!GRAPHEME_SEGMENTER) return richTextCodePointBoundary(text, index);
  let boundary = 0;
  for (const { index: start } of GRAPHEME_SEGMENTER.segment(text)) {
    if (start > index) break;
    boundary = start;
  }
  return boundary;
}

/** Words are runs of non-space characters, so tabs and no-break spaces separate them too. */
export function countRichTextWords(text: string) {
  return text.split(/\s+/).filter((word) => word !== '').length;
}

const featureSet = new Set<string>(RICH_TEXT_FEATURES);

/**
 * The supported features in a fixed order with duplicates and unknown names removed. A new array
 * with the same features, in any order, gives the same list. Without a list, every feature.
 */
export function normalizeRichTextFeatures(features: readonly string[] | undefined) {
  // No list means every supported feature, like a starter kit.
  if (features === undefined) return [...RICH_TEXT_FEATURES];
  const selected = new Set(features);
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

/** What has a keyboard shortcut: every action, plus the link popover. */
export type RichTextShortcutId = RichTextAction | 'link';

type Shortcut = { key: string; shift?: boolean; alt?: boolean };

/** The binding each extension registers, as `Mod` plus these keys. */
const SHORTCUTS: Record<RichTextShortcutId, Shortcut> = {
  bold: { key: 'B' },
  italic: { key: 'I' },
  underline: { key: 'U' },
  strike: { key: 'S', shift: true },
  code: { key: 'E' },
  undo: { key: 'Z' },
  redo: { key: 'Z', shift: true },
  bulletList: { key: '8', shift: true },
  orderedList: { key: '7', shift: true },
  blockquote: { key: 'B', shift: true },
  heading1: { key: '1', alt: true },
  heading2: { key: '2', alt: true },
  heading3: { key: '3', alt: true },
  link: { key: 'K' },
};

/** The keys to show for an action, such as `['Ctrl', 'Shift', 'S']` or `['⌘', '⇧', 'S']`. */
export function richTextShortcutKeys(action: RichTextShortcutId, isMac: boolean) {
  const { key, shift, alt } = SHORTCUTS[action];
  return isMac
    ? ['⌘', ...(shift ? ['⇧'] : []), ...(alt ? ['⌥'] : []), key]
    : ['Ctrl', ...(shift ? ['Shift'] : []), ...(alt ? ['Alt'] : []), key];
}

/** The `aria-keyshortcuts` value for an action: `Control` or `Meta`, never `Mod`. */
export function richTextAriaKeyShortcuts(action: RichTextShortcutId, isMac: boolean) {
  const { key, shift, alt } = SHORTCUTS[action];
  return [
    isMac ? 'Meta' : 'Control',
    ...(shift ? ['Shift'] : []),
    ...(alt ? ['Alt'] : []),
    key,
  ].join('+');
}

/** The protocols a link may use. Everything else, including `javascript:` and `data:`, is refused. */
export const RICH_TEXT_LINK_PROTOCOLS = ['http', 'https', 'mailto'] as const;

// Browsers ignore tabs, newlines and other control characters, and leading spaces, inside a scheme.
const IGNORED_IN_SCHEME = /[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

function schemeOf(url: string) {
  return SCHEME.exec(url.replace(IGNORED_IN_SCHEME, ''))?.[1]?.toLowerCase() ?? null;
}

// Controls, format characters (zero-width, bidi marks, soft hyphen) and every kind of space.
const INVISIBLE_OR_SPACE = /[\p{Cc}\p{Cf}\p{Z}]/u;

/**
 * True when `url` is an unambiguous absolute address with an allowed protocol, read from the raw
 * text: `http://` or `https://` followed by a host, or `mailto:` followed by an address. A relative
 * address (`https:example.test`), a protocol-relative one, any invisible or format character and
 * any other scheme (`javascript:`, `data:`, `vbscript:`, `file:`) are not. Used for the link
 * dialog, for loaded HTML and for pasted HTML.
 */
export function isAllowedRichTextUri(url: string | null | undefined) {
  if (!url || INVISIBLE_OR_SPACE.test(url)) return false;
  if (/^mailto:/i.test(url)) return url.length > 'mailto:'.length;
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname !== '' && (parsed.protocol === 'http:' || parsed.protocol === 'https:');
  } catch {
    return false;
  }
}

export type RichTextLinkInput = { ok: true; href: string } | { ok: false };

/**
 * Turns what the user typed into an address to store. A plain domain such as `example.com` gets
 * `https://`; an address with an allowed protocol is kept; anything else is refused.
 */
export function normalizeRichTextLinkInput(input: string): RichTextLinkInput {
  // Only ordinary spaces are trimmed. A control, format or separator character anywhere else,
  // edges included, refuses the address through the guard below.
  const text = input.replace(/^ +| +$/g, '');
  if (!text) return { ok: false };
  if (schemeOf(text) === null) {
    // `//host`, `/path`, `#anchor` and `localhost:3000` are not a plain domain.
    if (/^[/\\#?]/.test(text) || /\s/.test(text)) return { ok: false };
    const href = `https://${text}`;
    return isAllowedRichTextUri(href) ? { ok: true, href } : { ok: false };
  }
  // The address is stored as typed once the guard accepts it, so applying it again changes nothing.
  return isAllowedRichTextUri(text) ? { ok: true, href: text } : { ok: false };
}

/** The levels `RichTextEditorHeading` supports. */
export const RICH_TEXT_HEADING_LEVELS = [1, 2, 3] as const;
export type RichTextHeadingLevel = (typeof RICH_TEXT_HEADING_LEVELS)[number];

/** The data-slot of a toolbar action button. */
export function richTextActionSlot(action: RichTextAction) {
  switch (action) {
    case 'undo':
    case 'redo':
      return 'rich-text-editor-history-button';
    case 'bulletList':
    case 'orderedList':
    case 'blockquote':
      return 'rich-text-editor-block-button';
    case 'heading1':
    case 'heading2':
    case 'heading3':
      return 'rich-text-editor-heading';
    default:
      return 'rich-text-editor-mark-button';
  }
}
