import {
  getReadableForeground,
  normalizeHex,
  paletteFill,
} from '@/registry/shared/lib/label-color';

/** A label id: a string or a number. The picker value is an array of ids. */
export type LabelId = string | number;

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
  /**
   * The name of the color. The color picker uses it as the accessible name of the swatch, so it must
   * tell colors apart without seeing them. The default names are neutral ("Color 1"): a theme decides
   * the real hue, so a hue name would be wrong on a grayscale theme. Name your own entries ("Red").
   */
  name: string;
  color: string;
  /**
   * A static Tailwind class that fills a swatch with this color, for example `bg-chart-1`. Write it
   * as a literal so Tailwind sees it. With it the swatch needs no inline style, which a strict
   * Content Security Policy (`style-src 'self'`) would block. Without it the color is applied to the
   * swatch from JavaScript (server rendered markup has an inline style instead).
   */
  className?: string;
  /**
   * A theme token that reads on `color` in light and dark. Only set for a real shadcn pair
   * (`primary` and `primary-foreground`), because the other tokens have no guaranteed partner.
   */
  foreground?: string;
}

export interface ResolvedLabelColor {
  /** A CSS color value: `var(--chart-1)` for a token, the normalized hex for a hex color. */
  color: string;
  /** A CSS color that reads on `color`, when there is a guaranteed one. */
  foreground?: string;
  /** The static fill class of a palette entry that has one. Hex colors never have it. */
  className?: string;
}

/**
 * The default palette follows the theme of the app: it only references the shadcn semantic tokens
 * (`--chart-1` to `--chart-5`, `--primary` and `--destructive`), so it adds no custom properties.
 * Themes with colorful chart tokens get a colorful palette, grayscale themes get shades. Because
 * the hues are not guaranteed, every entry has a name, and the swatch is only a decoration next
 * to the label text. Pass `palette` to the root to bring your own entries.
 */
export const defaultLabelPalette: readonly PaletteEntry[] = [
  { token: 'chart-1', name: 'Color 1', color: 'var(--chart-1)', className: 'bg-chart-1' },
  { token: 'chart-2', name: 'Color 2', color: 'var(--chart-2)', className: 'bg-chart-2' },
  { token: 'chart-3', name: 'Color 3', color: 'var(--chart-3)', className: 'bg-chart-3' },
  { token: 'chart-4', name: 'Color 4', color: 'var(--chart-4)', className: 'bg-chart-4' },
  { token: 'chart-5', name: 'Color 5', color: 'var(--chart-5)', className: 'bg-chart-5' },
  {
    token: 'primary',
    name: 'Color 6',
    color: 'var(--primary)',
    className: 'bg-primary',
    foreground: 'var(--primary-foreground)',
  },
  {
    token: 'destructive',
    name: 'Color 7',
    color: 'var(--destructive)',
    className: 'bg-destructive',
  },
];

/** The tokens of the default palette. */
export const labelPaletteTokens = defaultLabelPalette.map((entry) => entry.token);

const FALLBACK_COLOR: ResolvedLabelColor = {
  color: 'var(--muted-foreground)',
  foreground: 'var(--background)',
  className: 'bg-muted-foreground',
};

/** Resolves a label color to CSS values. Unknown tokens and invalid hex fall back to a neutral color. */
export function resolveLabelColor(
  color: LabelColor,
  palette: readonly PaletteEntry[] = defaultLabelPalette
): ResolvedLabelColor {
  if ('token' in color) {
    const entry = palette.find((item) => item.token === color.token);
    return entry
      ? {
          color: entry.color,
          foreground: entry.foreground,
          className: paletteFill(entry.className),
        }
      : FALLBACK_COLOR;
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
