'use client';

import { useMediaQuery } from '@/registry/shared/hooks/use-media-query';

export default function DefaultExample() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hasCoarsePointer = useMediaQuery('(pointer: coarse)');

  return (
    <dl className="grid gap-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt>Viewport at least 768px wide</dt>
        <dd data-testid="breakpoint">{String(isDesktop)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Reduced motion requested</dt>
        <dd data-testid="reduced-motion">{String(prefersReducedMotion)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Coarse pointer</dt>
        <dd data-testid="coarse-pointer">{String(hasCoarsePointer)}</dd>
      </div>
    </dl>
  );
}
