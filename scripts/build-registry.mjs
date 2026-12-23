// Builds one registry per shadcn base-style pair into public/r/<base>-<style>,
// served as https://ui.cescovalle.com/r/{style}/{name}.json.
//
// - Shared items are published unchanged for every base.
// - Items whose file paths contain {base} ship one variant per base, from
//   registry/bases/<base>/.
// - Styles (vega, nova, ...) only change how the shadcn components pulled in
//   through registryDependencies look, so each base's output is copied as-is
//   to all of its styles.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

export const BASES = ['base', 'radix', 'aria'];
export const STYLES = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'rhea', 'sera'];
const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
function findShadcnCli() {
  let directory = path.dirname(require.resolve('shadcn'));
  while (true) {
    const packagePath = path.join(directory, 'package.json');
    if (existsSync(packagePath)) {
      const manifest = JSON.parse(readFileSync(packagePath, 'utf8'));
      if (manifest.name === 'shadcn') {
        const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.shadcn;
        if (typeof bin !== 'string' || !bin || !existsSync(path.resolve(directory, bin))) {
          throw new Error(`The installed shadcn package has no valid CLI bin: ${packagePath}`);
        }
        return path.resolve(directory, bin);
      }
    }
    const parent = path.dirname(directory);
    if (parent === directory) throw new Error('Could not find the installed shadcn package.json.');
    directory = parent;
  }
}
const shadcnCli = findShadcnCli();
const out = path.join(root, 'public/r');
const tmp = path.join(root, '.registry-build');
const source = readFileSync(path.join(root, 'registry.json'), 'utf8');

// Install target of every registry file of a base, so an item can import a file that another
// item ships.
function getRegistryTargets(base) {
  return new Map(
    JSON.parse(source.replaceAll('{base}', base)).items.flatMap((item) =>
      (item.files ?? []).map((file) => [
        file.path,
        // A hook without a target installs into the consumer's hooks alias folder.
        file.target ??
          (file.type === 'registry:hook' ? `hooks/${path.posix.basename(file.path)}` : file.path),
      ])
    )
  );
}

function rewriteBaseUiImports(directory, base, registryTargets = getRegistryTargets(base)) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      rewriteBaseUiImports(entryPath, base, registryTargets);
      continue;
    }
    if (!entry.name.endsWith('.json')) continue;

    const item = JSON.parse(readFileSync(entryPath, 'utf8'));
    let changed = false;
    const files = item.files ?? [];
    const targets = new Map(files.map((file) => [file.path, file.target ?? file.path]));

    function findTarget(sourcePath) {
      for (const candidate of [sourcePath, `${sourcePath}.tsx`, `${sourcePath}.ts`]) {
        if (targets.has(candidate)) return { target: targets.get(candidate), isOwn: true };
      }
      // A file shipped by another item (for example money-field importing number-field).
      for (const candidate of [sourcePath, `${sourcePath}.tsx`, `${sourcePath}.ts`]) {
        if (registryTargets.has(candidate)) {
          return { target: registryTargets.get(candidate), isOwn: false };
        }
      }
      return undefined;
    }

    function installedImport(specifier, file) {
      let target;
      if (specifier.startsWith('@/registry/')) {
        target = findTarget(`registry/${specifier.slice('@/registry/'.length)}`)?.target;
      } else if (specifier.startsWith('.')) {
        const sourcePath = path.posix.normalize(
          path.posix.join(path.posix.dirname(file.path), specifier)
        );
        const found = findTarget(sourcePath);
        target = found?.target;
        // A hook another item installs sits in the folder of the consumer's hooks alias, so it is
        // imported through the alias (shadcn rewrites it), never by a relative path.
        if (found && !found.isOwn && target.startsWith('hooks/'))
          return `@/${target.replace(/\.(?:tsx?|jsx?)$/, '')}`;
        if (target) {
          let relative = path.posix.relative(path.posix.dirname(file.target ?? file.path), target);
          relative = relative.replace(/\.(?:tsx?|jsx?)$/, '');
          return relative.startsWith('.') ? relative : `./${relative}`;
        }
      }

      return target ? `@/${target.replace(/\.(?:tsx?|jsx?)$/, '')}` : specifier;
    }

    for (const file of files) {
      if (!file.content) continue;
      const content = file.content.replace(
        /(\bfrom\s+)(['"])([^'"]+)\2/g,
        (match, from, quote, specifier) => {
          const resolved = installedImport(specifier, file);
          const rewritten = resolved.replace(`@/registry/bases/${base}/ui/`, '@/components/ui/');
          return rewritten === specifier ? match : `${from}${quote}${rewritten}${quote}`;
        }
      );
      changed ||= content !== file.content;
      file.content = content;
    }
    if (changed) writeFileSync(entryPath, `${JSON.stringify(item, null, 2)}\n`);
  }
}

rmSync(out, { recursive: true, force: true });
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

try {
  for (const base of BASES) {
    const registryFile = path.join(tmp, `registry-${base}.json`);
    const registry = JSON.parse(source.replaceAll('{base}', base));
    for (const item of registry.items) {
      for (const field of ['registryDependencies', 'dependencies', 'files']) {
        const mappingKey = `${field}ByBase`;
        if (!Object.hasOwn(item, mappingKey)) continue;
        const mapping = item[mappingKey];
        if (!mapping || typeof mapping !== 'object' || !Array.isArray(mapping[base])) {
          throw new Error(
            `Registry item "${item.name}" is missing ${mappingKey} for base "${base}".`
          );
        }
        item[field] = [...(item[field] ?? []), ...mapping[base]];
        delete item[mappingKey];
      }
    }
    writeFileSync(registryFile, `${JSON.stringify(registry, null, 2)}\n`);

    const baseOut = path.join(tmp, 'out', base);
    execFileSync(process.execPath, [shadcnCli, 'build', registryFile, '-o', baseOut], {
      cwd: root,
      stdio: 'inherit',
    });
    rewriteBaseUiImports(baseOut, base);

    for (const style of STYLES) {
      cpSync(baseOut, path.join(out, `${base}-${style}`), { recursive: true });
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.warn(`Registry built in ${path.relative(root, out)}/{style}/{name}.json`);
