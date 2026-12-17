import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';
import { describe, expect, it } from 'vitest';

import { componentDocs } from '@/app/components/_docs';
import { componentNames, unknownComponentRoutePattern } from '@/app/components/_docs/route-lists';
import { generateComponentParams } from '@/app/components/_docs/routes';

import nextConfig from '../../../next.config';

async function sources() {
  const rewrites = await nextConfig.rewrites?.();
  const redirects = await nextConfig.redirects?.();
  if (!rewrites || Array.isArray(rewrites) || !redirects?.[0]) {
    throw new Error('next.config.ts must define beforeFiles rewrites and redirects');
  }
  const rewrite = rewrites.beforeFiles?.[0];
  const redirect = redirects[0];
  if (!rewrite || !redirect) throw new Error('missing rewrite or redirect');
  return { rewrite, redirect };
}

describe('next.config component route rules', () => {
  it('keeps the doc routes and the component docs in sync', () => {
    expect([...componentNames].sort()).toEqual(Object.keys(componentDocs).sort());
  });

  it('never rewrites a generated static param', async () => {
    const { rewrite } = await sources();
    const matcher = getPathMatch(rewrite.source);
    for (const { base, name } of generateComponentParams()) {
      expect(matcher(`/components/${base}/${name}`)).toBe(false);
    }
  });

  it('rewrites an unknown base, an unknown name, or both to a path with no route', async () => {
    const { rewrite } = await sources();
    const matcher = getPathMatch(rewrite.source);
    for (const path of [
      '/components/nobase/multi-select',
      '/components/base/does-not-exist',
      '/components/nobase/nothing',
      '/components/base/multi-select-x',
      '/components/base/x-multi-select',
      '/components/xbase/multi-select',
    ]) {
      expect(matcher(path)).not.toBe(false);
    }
    expect(rewrite.destination).toBe('/_not-found-route');
  });

  it('ignores single-segment and deeper paths', async () => {
    const { rewrite } = await sources();
    const matcher = getPathMatch(rewrite.source);
    expect(matcher('/components/multi-select')).toBe(false);
    expect(matcher('/components/base/multi-select/extra')).toBe(false);
  });

  it('keeps the legacy redirect for non-base single segments only', async () => {
    const { redirect } = await sources();
    const matcher = getPathMatch(redirect.source);
    expect(matcher('/components/multi-select')).toEqual({ name: 'multi-select' });
    for (const base of ['base', 'radix', 'aria']) {
      expect(matcher(`/components/${base}`)).toBe(false);
    }
    expect(matcher('/components/base/multi-select')).toBe(false);
    expect(redirect.permanent).toBe(true);
    expect(redirect.destination).toBe('/components/base/:name');
  });
});

describe('unknownComponentRoutePattern', () => {
  it('escapes regex-special characters in names', () => {
    const matcher = getPathMatch(
      `/components/:pair(${unknownComponentRoutePattern(['base'], ['a.b', 'c+d', 'e(f)', 'g|h'])})`
    );
    for (const name of ['a.b', 'c+d', 'e(f)', 'g|h']) {
      expect(matcher(`/components/base/${name}`)).toBe(false);
    }
    for (const name of ['axb', 'ccd', 'e', 'g']) {
      expect(matcher(`/components/base/${name}`)).not.toBe(false);
    }
  });
});
