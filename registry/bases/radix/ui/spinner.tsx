import * as React from 'react';

import { cn } from 'cn';

import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <IconPlaceholder
      lucide="LoaderCircleIcon"
      tabler="IconLoader"
      hugeicons="Loading03Icon"
      phosphor="SpinnerIcon"
      remixicon="RiLoaderLine"
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
