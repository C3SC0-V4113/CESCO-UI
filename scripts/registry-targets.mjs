import path from 'node:path';

/**
 * Install location of every registry file of a base, so an item can import a file that another
 * item ships. A `registry:hook` without a target goes to the consumer's hooks alias folder, which
 * is why it is flagged: it can only be imported through the alias. An explicit target is a fixed
 * path and keeps its relative import.
 */
export function getRegistryTargets(source, base) {
  const targets = new Map();
  for (const item of JSON.parse(source.replaceAll('{base}', base)).items) {
    // Files of this base listed under filesByBase (such as date-range-picker's react-day-picker
    // adapter) are importable by other items just like the shared ones.
    for (const file of [...(item.files ?? []), ...(item.filesByBase?.[base] ?? [])]) {
      const isAliasedHook = file.type === 'registry:hook' && !file.target;
      // Two items can ship the same source file. A targetless hook is where a dependency installs
      // it, so an item that pins a target for the same file never replaces that entry.
      if (targets.get(file.path)?.isAliasedHook && !isAliasedHook) continue;
      targets.set(file.path, {
        target: isAliasedHook
          ? `hooks/${path.posix.basename(file.path)}`
          : (file.target ?? file.path),
        isAliasedHook,
      });
    }
  }
  return targets;
}

/** The alias import of a targetless hook that another item ships, or undefined. */
export function aliasedHookImport(entry) {
  return entry?.isAliasedHook ? `@/${entry.target.replace(/\.(?:tsx?|jsx?)$/, '')}` : undefined;
}
