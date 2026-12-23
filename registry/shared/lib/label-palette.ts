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

/** A palette color. `color` and `foreground` are CSS values that reference existing theme tokens. */
export interface PaletteEntry {
  token: string;
  /** Default English name. The swatch is decorative, so the name carries the meaning. */
  name: string;
  color: string;
  /**
   * A theme token that reads on `color` in light and dark. Only set when the theme's tokens
   * guarantee 4.5:1 in both modes.
   */
  foreground?: string;
}

export interface ResolvedLabelColor {
  /** A CSS color value: `var(--chart-1)` for a token, the normalized hex for a hex color. */
  color: string;
  /** A CSS color that reads on `color`, when there is a guaranteed one. */
  foreground?: string;
}

/**
 * The default palette follows the theme of the app: it only references the shadcn semantic tokens
 * (`--chart-1` to `--chart-5`, `--primary` and `--destructive`), so it adds no custom properties.
 * Themes with colorful chart tokens get a colorful palette, grayscale themes get shades. Because
 * the hues are not guaranteed, every entry has a name, and the swatch is only a decoration next
 * to the label text. Pass `palette` to the root to bring your own entries.
 */
export const defaultLabelPalette: readonly PaletteEntry[] = [
  { token: 'chart-1', name: 'Chart 1', color: 'var(--chart-1)' },
  { token: 'chart-2', name: 'Chart 2', color: 'var(--chart-2)' },
  { token: 'chart-3', name: 'Chart 3', color: 'var(--chart-3)' },
  { token: 'chart-4', name: 'Chart 4', color: 'var(--chart-4)' },
  { token: 'chart-5', name: 'Chart 5', color: 'var(--chart-5)' },
  {
    token: 'primary',
    name: 'Primary',
    color: 'var(--primary)',
    foreground: 'var(--primary-foreground)',
  },
  {
    token: 'destructive',
    name: 'Destructive',
    color: 'var(--destructive)',
    foreground: 'var(--primary-foreground)',
  },
];

/** The tokens of the default palette. */
export const labelPaletteTokens = defaultLabelPalette.map((entry) => entry.token);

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
  if (palette.length === 0) return { token: 'chart-1' };
  const used = new Set(labels.flatMap(({ color }) => ('token' in color ? [color.token] : [])));
  const unused = palette.find((entry) => !used.has(entry.token));
  return { token: (unused ?? palette[labels.length % palette.length]!).token };
}
