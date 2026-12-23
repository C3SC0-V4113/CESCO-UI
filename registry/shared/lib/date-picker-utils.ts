import type { Ref } from 'react';

export function assignRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

export function mergeIds(...ids: (string | undefined | false)[]): string | undefined {
  const merged = ids.filter(Boolean).join(' ').trim();
  return merged || undefined;
}
