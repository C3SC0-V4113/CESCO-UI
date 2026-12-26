// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { contrastRatio, type Rgb } from '@/registry/shared/lib/label-color';
import { defaultLabelPalette, labelPaletteTokens } from '@/registry/shared/lib/label-palette';

const root = path.resolve(import.meta.dirname, '../../..');
type Theme = 'light' | 'dark';
const themes: Theme[] = ['light', 'dark'];

// The palette in `label-palette.ts` is the single source: it names the theme tokens, and the
// contrast tests resolve those tokens from the real `app/globals.css`.
function readBlock(css: string, selector: string) {
  const start = css.indexOf(`\n${selector} {`);
  const end = css.indexOf('\n}', start);
  return css.slice(start, end);
}
function readThemeVars(theme: Theme) {
  const css = readFileSync(path.join(root, 'app/globals.css'), 'utf8');
  const block = readBlock(css, theme === 'light' ? ':root' : '.dark');
  return Object.fromEntries(
    [...block.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)].map((match) => [match[1], match[2]])
  ) as Record<string, string>;
}
function resolveVar(theme: Theme, reference: string) {
  const name = /^var\(--([\w-]+)\)$/.exec(reference)?.[1];
  if (!name) throw new Error(`Not a token reference: ${reference}`);
  const value = readThemeVars(theme)[name];
  if (!value) throw new Error(`--${name} is not defined in ${theme}`);
  return oklchToRgb(value);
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

const semanticTokens = new Set([
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'primary',
  'primary-foreground',
  'destructive',
]);

describe('label palette', () => {
  it('only references existing theme tokens and adds no custom properties', () => {
    const registry = JSON.parse(readFileSync(path.join(root, 'registry.json'), 'utf8')) as {
      items: { name: string; cssVars?: unknown }[];
    };
    expect(registry.items.find((item) => item.name === 'label-picker')!.cssVars).toBeUndefined();
    for (const entry of defaultLabelPalette) {
      for (const reference of [entry.color, entry.foreground].filter(Boolean) as string[]) {
        const name = /^var\(--([\w-]+)\)$/.exec(reference)?.[1];
        expect(semanticTokens.has(name ?? '')).toBe(true);
      }
    }
    for (const theme of themes) {
      const vars = readThemeVars(theme);
      for (const name of semanticTokens) expect(vars[name]).toBeDefined();
    }
  });

  it('names every entry and keeps the tokens in sync', () => {
    expect(defaultLabelPalette.map((entry) => entry.token)).toEqual([...labelPaletteTokens]);
    expect(new Set(defaultLabelPalette.map((entry) => entry.name)).size).toBe(
      defaultLabelPalette.length
    );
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
  const withForeground = defaultLabelPalette.filter((entry) => entry.foreground);

  it('has a foreground only on primary, the one real shadcn pair', () => {
    expect(withForeground.map((entry) => entry.token)).toEqual(['primary']);
  });

  it.each(withForeground.map((entry) => [entry.token, entry] as const))(
    'keeps %s at 4.5:1 or more against its foreground',
    (_token, entry) => {
      expect(
        contrastRatio(resolveVar(theme, entry.color), resolveVar(theme, entry.foreground!))
      ).toBeGreaterThanOrEqual(4.5);
    }
  );
});

describe('label-badge server module', () => {
  const source = readFileSync(
    path.join(root, 'registry/shared/components/label-badge.tsx'),
    'utf8'
  );
  const imports = [...source.matchAll(/^import[^;]*?from '([^']+)';/gm)].map((match) => match[1]);

  it('is not a client module', () => {
    expect(source).not.toMatch(/^['"]use client['"]/m);
  });

  it('imports no hooks, no context and no multi-select', () => {
    expect(imports.filter((name) => name!.includes('multi-select'))).toEqual([]);
    expect(imports.filter((name) => name!.includes('label-picker'))).toEqual([]);
    expect(source).not.toMatch(/\buse[A-Z]\w*\(|createContext|useContext/);
    const reactImports = [...source.matchAll(/import (type )?\{[^}]*\} from 'react';/g)];
    for (const match of reactImports) expect(match[1]).toBe('type ');
  });
});
