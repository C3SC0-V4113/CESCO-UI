// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  contrastRatio,
  getReadableForeground,
  normalizeHex,
  parseHex,
  relativeLuminance,
  type Rgb,
} from '@/registry/shared/lib/label-color';

describe('parseHex and normalizeHex', () => {
  it('parses 3 and 6 digit hex, with or without the hash, ignoring case and spaces', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
    expect(parseHex('0A0')).toEqual([0, 170, 0]);
    expect(parseHex(' #1D4ED8 ')).toEqual([29, 78, 216]);
  });

  it('normalizes to lowercase #rrggbb', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('1D4ED8')).toBe('#1d4ed8');
    expect(normalizeHex('#000000')).toBe('#000000');
  });

  it.each(['', '#', '#ff', '#ffff', '#fffff', '#fffffff', '#ggg', 'red', 'rgb(0,0,0)', '#12 345'])(
    'rejects %j',
    (value) => {
      expect(parseHex(value)).toBeNull();
      expect(normalizeHex(value)).toBeNull();
    }
  );
});

describe('contrast helpers', () => {
  it('matches the WCAG reference values', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 10);
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 10);
    // #767676 on white is the classic 4.54:1 boundary gray.
    expect(contrastRatio([0x76, 0x76, 0x76], [255, 255, 255])).toBeCloseTo(4.54, 2);
  });

  it('does not depend on the order', () => {
    const a: Rgb = [12, 99, 200];
    const b: Rgb = [240, 200, 10];
    expect(contrastRatio(a, b)).toBe(contrastRatio(b, a));
  });
});

describe('getReadableForeground', () => {
  const white: Rgb = [255, 255, 255];
  const black: Rgb = [0, 0, 0];
  const readable = (rgb: Rgb) => {
    const hex = `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
    const foreground = getReadableForeground(hex);
    return contrastRatio(rgb, foreground === '#ffffff' ? white : black);
  };

  it('picks black on light colors and white on dark colors', () => {
    expect(getReadableForeground('#ffffff')).toBe('#000000');
    expect(getReadableForeground('#ffff00')).toBe('#000000');
    expect(getReadableForeground('#000000')).toBe('#ffffff');
    expect(getReadableForeground('#1d4ed8')).toBe('#ffffff');
  });

  it('reaches 4.5:1 on every color of a sweep of the sRGB cube', () => {
    let worst = Infinity;
    const steps = [0, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170, 187, 204, 221, 238, 255];
    for (const red of steps)
      for (const green of steps)
        for (const blue of steps) worst = Math.min(worst, readable([red, green, blue]));
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });

  it('reaches 4.5:1 across the gray ramp, around the crossover at luminance 0.179', () => {
    let worst = Infinity;
    for (let channel = 0; channel <= 255; channel += 1)
      worst = Math.min(worst, readable([channel, channel, channel]));
    expect(worst).toBeGreaterThanOrEqual(4.5);
    // The crossover gray sits near #777777: both sides of it, and the primaries.
    for (const rgb of [
      [0x75, 0x75, 0x75],
      [0x76, 0x76, 0x76],
      [0x77, 0x77, 0x77],
      [0x78, 0x78, 0x78],
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [0, 255, 255],
      [255, 0, 255],
    ] as const)
      expect(readable(rgb)).toBeGreaterThanOrEqual(4.5);
  });

  it('falls back to black for invalid input', () => {
    expect(getReadableForeground('nope')).toBe('#000000');
  });
});
