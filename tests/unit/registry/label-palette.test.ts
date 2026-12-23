// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { contrastRatio, type Rgb } from '@/registry/shared/lib/label-color';
import { defaultLabelPalette, labelPaletteTokens } from '@/registry/shared/lib/label-palette';

const root = path.resolve(import.meta.dirname, '../../..');
type Theme = 'light' | 'dark';
const themes: Theme[] = ['light', 'dark'];

// The registry item is the source of truth for the palette values. The site CSS and the tests read
// from it, so they cannot drift.
const registry = JSON.parse(readFileSync(path.join(root, 'registry.json'), 'utf8')) as {
  items: { name: string; cssVars?: Record<Theme, Record<string, string>> }[];
};
const cssVars = registry.items.find((item) => item.name === 'label-picker')!.cssVars!;

function readBlock(css: string, selector: string) {
  const start = css.indexOf(`\n${selector} {`);
  const end = css.indexOf('\n}', start);
  return css.slice(start, end);
}
function readSiteVars(theme: Theme) {
  const css = readFileSync(path.join(root, 'app/globals.css'), 'utf8');
  const block = readBlock(css, theme === 'light' ? ':root' : '.dark');
  return Object.fromEntries(
    [...block.matchAll(/^\s*--(label-[\w-]+):\s*([^;]+);/gm)].map((match) => [match[1], match[2]])
  );
}

// OKLCH to sRGB, clamped to the gamut (browsers gamut-map, which only moves colors inward).
function oklchToRgb(value: string): Rgb {
  const match = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(value.trim());
  if (!match) throw new Error(`Unsupported color: ${value}`);
  const [lightness, chroma, hue] = [Number(match[1]), Number(match[2]), Number(match[3])] as const;
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const encode = (channel: number) => {
    const clamped = Math.min(1, Math.max(0, channel));
    return 255 * (clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055);
  };
  return linear.map(encode) as unknown as Rgb;
}

describe('label palette tokens', () => {
  it.each(themes)('declares a color and a foreground for every token in %s', (theme) => {
    const expected = labelPaletteTokens.flatMap((token) => [
      `label-${token}`,
      `label-${token}-foreground`,
    ]);
    expect(Object.keys(cssVars[theme]).sort()).toEqual([...expected].sort());
  });

  it.each(themes)('keeps app/globals.css in sync with the registry cssVars in %s', (theme) => {
    expect(readSiteVars(theme)).toEqual(cssVars[theme]);
  });

  it('points the default palette at those custom properties', () => {
    expect(defaultLabelPalette.map((entry) => entry.token)).toEqual([...labelPaletteTokens]);
    for (const entry of defaultLabelPalette) {
      expect(entry.color).toBe(`var(--label-${entry.token})`);
      expect(entry.foreground).toBe(`var(--label-${entry.token}-foreground)`);
    }
  });

  it.each(['registry/shared/components/label-picker.tsx', 'registry/shared/lib/label-palette.ts'])(
    'has no raw colors in %s',
    (file) => {
      const source = readFileSync(path.join(root, file), 'utf8');
      expect(source).not.toMatch(/#[\da-f]{3,8}\b|oklch\(|rgba?\(|hsla?\(/i);
    }
  );
});

describe.each(themes)('label palette contrast in %s', (theme) => {
  it.each(labelPaletteTokens)('keeps %s at 4.5:1 or more against its foreground', (token) => {
    const background = oklchToRgb(cssVars[theme][`label-${token}`]!);
    const foreground = oklchToRgb(cssVars[theme][`label-${token}-foreground`]!);
    expect(contrastRatio(background, foreground)).toBeGreaterThanOrEqual(4.5);
  });
});
