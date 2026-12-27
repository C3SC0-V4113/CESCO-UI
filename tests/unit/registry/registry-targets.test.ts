import { describe, expect, it } from 'vitest';

import { aliasedHookImport, getRegistryTargets } from '../../../scripts/registry-targets.mjs';

const source = JSON.stringify({
  items: [
    {
      name: 'hooks',
      files: [
        { path: 'registry/shared/hooks/free.ts', type: 'registry:hook' },
        { path: 'registry/shared/hooks/fixed.ts', type: 'registry:hook', target: 'hooks/fixed.ts' },
        { path: 'registry/shared/components/part.tsx', type: 'registry:component' },
      ],
    },
  ],
});

describe('registry targets with a duplicated file', () => {
  const shared = { path: 'registry/shared/hooks/dup.ts', type: 'registry:hook' };
  const pinned = { ...shared, target: 'hooks/dup.ts' };

  it.each([
    ['the targetless item first', [shared, pinned]],
    ['the targetless item last', [pinned, shared]],
  ])('keeps the targetless entry with %s', (_, files) => {
    const source = JSON.stringify({ items: files.map((file) => ({ name: 'x', files: [file] })) });
    const entry = getRegistryTargets(source, 'base').get(shared.path);
    expect(entry?.isAliasedHook).toBe(true);
    expect(aliasedHookImport(entry)).toBe('@/hooks/dup');
  });
});

describe('registry targets', () => {
  const targets = getRegistryTargets(source, 'base');

  it('imports a targetless hook through the hooks alias', () => {
    const entry = targets.get('registry/shared/hooks/free.ts');
    expect(entry).toEqual({ target: 'hooks/free.ts', isAliasedHook: true });
    expect(aliasedHookImport(entry)).toBe('@/hooks/free');
  });

  it('keeps the relative import of a hook with an explicit target', () => {
    const entry = targets.get('registry/shared/hooks/fixed.ts');
    expect(entry).toEqual({ target: 'hooks/fixed.ts', isAliasedHook: false });
    expect(aliasedHookImport(entry)).toBeUndefined();
  });

  it('keeps the relative import of a file that is not a hook', () => {
    expect(aliasedHookImport(targets.get('registry/shared/components/part.tsx'))).toBeUndefined();
    expect(aliasedHookImport(undefined)).toBeUndefined();
  });
});
