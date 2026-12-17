import { describe, expect, it } from 'vitest';

import { componentDocs } from '@/app/components/_docs';
import {
  componentBases,
  componentNames,
  unknownComponentRoutePattern,
} from '@/app/components/_docs/route-lists';
import { generateComponentParams } from '@/app/components/_docs/routes';

function matches(pattern: string, path: string) {
  return new RegExp(`^/components/(?:${pattern})$`).test(path);
}

describe('unknownComponentRoutePattern', () => {
  const pattern = unknownComponentRoutePattern();

  it('keeps the doc routes and the component docs in sync', () => {
    expect([...componentNames].sort()).toEqual(Object.keys(componentDocs).sort());
  });

  it('does not match any generated static param', () => {
    for (const { base, name } of generateComponentParams()) {
      expect(matches(pattern, `/components/${base}/${name}`)).toBe(false);
    }
  });

  it('matches an unknown base, an unknown name, or both', () => {
    expect(matches(pattern, '/components/nobase/multi-select')).toBe(true);
    expect(matches(pattern, '/components/base/does-not-exist')).toBe(true);
    expect(matches(pattern, '/components/nobase/nothing')).toBe(true);
  });

  it('does not treat a valid name as a prefix or suffix match', () => {
    expect(matches(pattern, '/components/base/multi-select-x')).toBe(true);
    expect(matches(pattern, '/components/base/x-multi-select')).toBe(true);
    expect(matches(pattern, '/components/xbase/multi-select')).toBe(true);
  });

  it('ignores single-segment and deeper paths', () => {
    expect(matches(pattern, '/components/multi-select')).toBe(false);
    expect(matches(pattern, '/components/base/multi-select/extra')).toBe(false);
  });

  it('escapes regex-special characters in names', () => {
    const custom = unknownComponentRoutePattern(['base'], ['a.b', 'c+d', 'e(f)', 'g|h']);
    expect(matches(custom, '/components/base/a.b')).toBe(false);
    expect(matches(custom, '/components/base/c+d')).toBe(false);
    expect(matches(custom, '/components/base/e(f)')).toBe(false);
    expect(matches(custom, '/components/base/g|h')).toBe(false);
    expect(matches(custom, '/components/base/axb')).toBe(true);
    expect(matches(custom, '/components/base/ccd')).toBe(true);
    expect(matches(custom, '/components/base/g')).toBe(true);
    expect(componentBases).toEqual(['base', 'radix', 'aria']);
  });
});
