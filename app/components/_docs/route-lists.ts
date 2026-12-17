import registry from '../../../registry.json';

/**
 * Dependency-free source of truth for the component docs routes. It is imported by
 * `next.config.ts`, so it must not pull in React, TSX, or path aliases.
 */
export const componentBases = ['base', 'radix', 'aria'] as const;
export const componentNames: string[] = registry.items.map(({ name }) => name);

function escapeSegment(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\/:-]/g, '\\$&');
}

/**
 * path-to-regexp pattern that matches any two-segment `/components/<base>/<name>` path whose
 * pair is not a prerendered docs route.
 */
export function unknownComponentRoutePattern(
  bases: readonly string[] = componentBases,
  names: readonly string[] = componentNames
) {
  const base = bases.map(escapeSegment).join('|');
  const name = names.map(escapeSegment).join('|');
  return `(?!(?:${base})/(?:${name})$)[^/]+/[^/]+`;
}

/** path-to-regexp source of the legacy `/components/<name>` redirect (any single non-base segment). */
export function legacyComponentRedirectSource(bases: readonly string[] = componentBases) {
  const excluded = bases.map((base) => `${escapeSegment(base)}$`).join('|');
  return `/components/:name((?!${excluded})[^/]+)`;
}
