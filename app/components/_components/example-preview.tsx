'use client';

import { Suspense, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

export function ExamplePreview({ preview }: { preview: ReactNode }) {
  const isHydrated = useHydrated();

  return (
    <div data-preview-hydrated={isHydrated}>
      <Suspense fallback={<Skeleton aria-busy="true" className="h-20 w-full" />}>
        {preview}
      </Suspense>
    </div>
  );
}
