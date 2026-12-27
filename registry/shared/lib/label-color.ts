/** An sRGB color as `[red, green, blue]`, each channel from 0 to 255. */
export type Rgb = readonly [number, number, number];

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;

/** Parses `#rgb` or `#rrggbb` (the `#` is optional, case is ignored). Returns null when invalid. */
export function parseHex(value: string): Rgb | null {
  const match = HEX.exec(value.trim());
  if (!match) return null;
  const digits = match[1]!;
  const full =
    digits.length === 3
      ? digits
          .split('')
          .map((digit) => digit + digit)
          .join('')
      : digits;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

/** Normalizes `#rgb` or `#rrggbb` to lowercase `#rrggbb`. Returns null when invalid. */
export function normalizeHex(value: string): string | null {
  const rgb = parseHex(value);
  if (!rgb) return null;
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/** WCAG 2.x relative luminance, from 0 (black) to 1 (white). */
export function relativeLuminance([red, green, blue]: Rgb): number {
  const [r, g, b] = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio between two colors, from 1 to 21. */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

/**
 * The text color, black or white, that reads better on `hex`. The better of the two always reaches
 * at least 4.58:1, so WCAG AA text holds on any color. Invalid input falls back to black.
 */
export function getReadableForeground(hex: string): '#000000' | '#ffffff' {
  const background = parseHex(hex);
  if (!background) return '#000000';
  return contrastRatio(background, WHITE) > contrastRatio(background, BLACK)
    ? '#ffffff'
    : '#000000';
}

/** A fill class counts only when it has text: an empty or blank `className` means no class. */
export function paletteFill(className: string | undefined): string | undefined {
  return className?.trim() || undefined;
}

const colorRefs = new Map<string, (element: HTMLElement | null) => (() => void) | undefined>();

/**
 * A ref callback that sets `--label-color` on an element through the CSSOM. Unlike a `style`
 * attribute in the HTML, that is allowed by a strict Content Security Policy (`style-src 'self'`).
 * It removes the property (and an empty `style` attribute) when the ref detaches or the color
 * changes. The callback is the same function for the same color, so a re-render does not run it
 * again. With `color` undefined it returns undefined and sets nothing.
 */
export function cssColorRef(color: string | undefined) {
  if (color === undefined) return undefined;
  let ref = colorRefs.get(color);
  if (!ref) {
    ref = (element) => {
      if (!element) return undefined;
      element.style.setProperty('--label-color', color);
      return () => {
        element.style.removeProperty('--label-color');
        if (!element.getAttribute('style')) element.removeAttribute('style');
      };
    };
    colorRefs.set(color, ref);
  }
  return ref;
}
