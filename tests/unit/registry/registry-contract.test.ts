// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../../..');
const BASES = ['base', 'radix', 'aria'];
const ICON_LIBRARIES = ['lucide', 'tabler', 'hugeicons', 'phosphor', 'remixicon'];

type RegistryItem = {
  name: string;
  type: string;
  dependencies?: string[];
  files?: { path: string; type: string; target?: string }[];
  registryDependencies?: string[];
};
const registry = JSON.parse(readFileSync(path.join(root, 'registry.json'), 'utf8')) as {
  items: RegistryItem[];
};

// Resolves the files of an item for every base it is published for.
function getItemFiles(item: RegistryItem) {
  return (item.files ?? []).flatMap(({ path: filePath }) =>
    filePath.includes('{base}')
      ? BASES.map((base) => filePath.replaceAll('{base}', base))
      : [filePath]
  );
}

describe('registry.json', () => {
  it('has unique item names', () => {
    const names = registry.items.map((item) => item.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('registry hooks', () => {
  it('classifies every item as a component or a hook', () => {
    const unknown = registry.items.filter(
      (item) => item.type !== 'registry:component' && item.type !== 'registry:hook'
    );
    expect(unknown).toEqual([]);
  });

  it('leaves hook targets unset so the CLI uses the hooks alias', () => {
    const hooks = registry.items.filter((item) => item.type === 'registry:hook');
    expect(hooks.length).toBeGreaterThan(0);
    for (const hook of hooks) {
      expect(hook.files?.every((file) => file.type === 'registry:hook')).toBe(true);
      expect(hook.files?.some((file) => file.target)).toBe(false);
      expect(hook.files?.map((file) => path.basename(file.path))).toEqual([`${hook.name}.ts`]);
    }
  });
});

describe.each(registry.items)('registry item $name', (item) => {
  const files = getItemFiles(item);

  it('has a source file for every base it is published for', () => {
    expect(files.length).toBeGreaterThan(0);
    const missing = files.filter((file) => !existsSync(path.join(root, file)));
    expect(missing).toEqual([]);
  });

  it('names an icon for every icon library in each IconPlaceholder', () => {
    const missing = files.flatMap((file) => {
      const source = readFileSync(path.join(root, file), 'utf8');
      const placeholders = source.match(/<IconPlaceholder\b[^>]*\/>/g) ?? [];
      return placeholders.flatMap((placeholder) =>
        ICON_LIBRARIES.filter(
          (library) => !new RegExp(`\\b${library}="\\w+"`).test(placeholder)
        ).map((library) => `${file}: ${library}`)
      );
    });
    expect(missing).toEqual([]);
  });

  it('uses no raw palette colors', () => {
    const withRawColors = files.filter((file) =>
      readFileSync(path.join(root, file), 'utf8').match(
        /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)\b/
      )
    );
    expect(withRawColors).toEqual([]);
  });
});

describe('rich-text-editor engine dependencies', () => {
  const item = registry.items.find(({ name }) => name === 'rich-text-editor');
  const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    dependencies: Record<string, string>;
  };
  const tiptap = (item?.dependencies ?? []).filter((name) => name.startsWith('@tiptap/'));

  it('pins every direct Tiptap package to one exact version', () => {
    expect(tiptap.length).toBe(17);
    const versions = new Set(tiptap.map((name) => name.slice(name.lastIndexOf('@') + 1)));
    expect(versions.size).toBe(1);
    expect([...versions][0]).toMatch(/^\d+\.\d+\.\d+$/);
    // Tiptap pins its own packages to each other, so core and pm are direct dependencies too.
    for (const required of ['@tiptap/core', '@tiptap/pm', '@tiptap/react', '@tiptap/extensions']) {
      expect(tiptap.some((name) => name.startsWith(`${required}@`))).toBe(true);
    }
  });

  it('pins the block extensions, ships the link popover primitives and no linkify', () => {
    expect(tiptap.some((name) => name.startsWith('@tiptap/extension-link@'))).toBe(false);
    for (const required of [
      '@tiptap/extension-heading',
      '@tiptap/extension-list',
      '@tiptap/extension-blockquote',
    ]) {
      expect(tiptap.filter((name) => name.startsWith(`${required}@`))).toHaveLength(1);
    }
    for (const required of ['popover', 'input', 'field']) {
      expect(item?.registryDependencies).toContain(required);
    }
  });

  it('pins the bubble menu and character count packages, public and MIT, never a pro package', () => {
    for (const required of ['@tiptap/extension-bubble-menu', '@tiptap/extension-character-count']) {
      expect(tiptap.filter((name) => name.startsWith(`${required}@`))).toHaveLength(1);
      const manifestEntry = JSON.parse(
        readFileSync(path.join(root, 'node_modules', required, 'package.json'), 'utf8')
      ) as { license: string; name: string };
      expect(manifestEntry.license).toBe('MIT');
    }
    expect(
      [...tiptap, ...Object.keys(manifest.dependencies)].some((name) =>
        name.startsWith('@tiptap-pro')
      )
    ).toBe(false);
  });

  it('matches the versions the app installs, with no range', () => {
    for (const entry of tiptap) {
      const name = entry.slice(0, entry.lastIndexOf('@'));
      expect(manifest.dependencies[name]).toBe(entry.slice(entry.lastIndexOf('@') + 1));
    }
  });

  it('ships no starter kit, private, collaboration, markdown or client sanitizer package', () => {
    const all = [...(item?.dependencies ?? []), ...Object.keys(manifest.dependencies)];
    expect(
      all.filter((name) =>
        /starter-kit|@tiptap-pro|collaboration|extension-markdown|@tiptap\/markdown|sanitize|dompurify/i.test(
          name
        )
      )
    ).toEqual([]);
  });
});
