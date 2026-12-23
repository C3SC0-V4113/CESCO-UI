import { getReadableForeground, normalizeHex } from '@/registry/shared/lib/label-color';

import type { MultiSelectValue } from '@/registry/shared/components/multi-select';

/** A label id: a string or a number. The picker value is an array of ids. */
export type LabelId = MultiSelectValue;

/**
 * A label color: a palette token (`{ token: 'blue' }`, resolved through the palette) or a hex
 * color the consumer stores (`{ hex }`).
 */
export type LabelColor = { token: string } | { hex: string };

/** Consumer-owned label data. `options` is the source of truth, the picker never stores labels. */
export interface Label<Id extends LabelId = string> {
  id: Id;
  name: string;
  color: LabelColor;
  description?: string;
  disabled?: boolean;
}

/** What `onCreate` receives: a label without its id. The consumer assigns the id. */
export type LabelDraft = Omit<Label<LabelId>, 'id'>;

/** A palette color. `color` and `foreground` are CSS values that reference custom properties. */
export interface PaletteEntry {
  token: string;
  /** Default English name. */
  name: string;
  color: string;
  foreground: string;
}

export interface ResolvedLabelColor {
  /** A CSS color value: `var(--label-blue)` for a token, the normalized hex for a hex color. */
  color: string;
  /** A CSS color that reads on `color`. */
  foreground: string;
}

/** The tokens of the default palette. Their values live in the `--label-*` custom properties. */
export const labelPaletteTokens = [
  'blue',
  'green',
  'orange',
  'purple',
  'red',
  'teal',
  'yellow',
  'pink',
  'indigo',
  'gray',
] as const;

const paletteNames: Record<(typeof labelPaletteTokens)[number], string> = {
  blue: 'Blue',
  green: 'Green',
  orange: 'Orange',
  purple: 'Purple',
  red: 'Red',
  teal: 'Teal',
  yellow: 'Yellow',
  pink: 'Pink',
  indigo: 'Indigo',
  gray: 'Gray',
};

export const defaultLabelPalette: readonly PaletteEntry[] = labelPaletteTokens.map((token) => ({
  token,
  name: paletteNames[token],
  color: `var(--label-${token})`,
  foreground: `var(--label-${token}-foreground)`,
}));

const FALLBACK_COLOR: ResolvedLabelColor = {
  color: 'var(--muted-foreground)',
  foreground: 'var(--background)',
};

/** Resolves a label color to CSS values. Unknown tokens and invalid hex fall back to a neutral color. */
export function resolveLabelColor(
  color: LabelColor,
  palette: readonly PaletteEntry[] = defaultLabelPalette
): ResolvedLabelColor {
  if ('token' in color) {
    const entry = palette.find((item) => item.token === color.token);
    return entry ? { color: entry.color, foreground: entry.foreground } : FALLBACK_COLOR;
  }
  const hex = normalizeHex(color.hex);
  return hex ? { color: hex, foreground: getReadableForeground(hex) } : FALLBACK_COLOR;
}

/**
 * The color a new label gets: the first palette color no label uses yet, and once every color is
 * used, round-robin by the number of labels. It only depends on the labels, so it is deterministic.
 */
export function nextLabelColor(
  labels: readonly Pick<Label<LabelId>, 'color'>[],
  palette: readonly PaletteEntry[] = defaultLabelPalette
): LabelColor {
  if (palette.length === 0) return { token: 'gray' };
  const used = new Set(labels.flatMap(({ color }) => ('token' in color ? [color.token] : [])));
  const unused = palette.find((entry) => !used.has(entry.token));
  return { token: (unused ?? palette[labels.length % palette.length]!).token };
}
