import path from 'node:path';

/**
 * Install location of every registry file of a base, so an item can import a file that another
 * item ships. A `registry:hook` without a target goes to the consumer's hooks alias folder, which
 * is why it is flagged: it can only be imported through the alias. An explicit target is a fixed
 * path and keeps its relative import.
 */
export function getRegistryTargets(source, base) {
  return new Map(
    JSON.parse(source.replaceAll('{base}', base)).items.flatMap((item) =>
      (item.files ?? []).map((file) => {
        const isAliasedHook = file.type === 'registry:hook' && !file.target;
        return [
          file.path,
          {
            target: isAliasedHook
              ? `hooks/${path.posix.basename(file.path)}`
              : (file.target ?? file.path),
            isAliasedHook,
          },
        ];
      })
    )
  );
}

/** The alias import of a targetless hook that another item ships, or undefined. */
export function aliasedHookImport(entry) {
  return entry?.isAliasedHook ? `@/${entry.target.replace(/\.(?:tsx?|jsx?)$/, '')}` : undefined;
}
