'use client';

import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

/** A positive signal that React hydrated, so a test can tell "stayed static" from "never ran". */
export function HydratedFlag() {
  return <span hidden data-slot="e2e-hydrated" data-hydrated={useHydrated()} />;
}
