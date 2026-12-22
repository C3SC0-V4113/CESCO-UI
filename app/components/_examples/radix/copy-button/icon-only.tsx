'use client';

import { CopyButton } from '@/registry/bases/radix/copy-button/copy-button';

export default function IconOnlyExample() {
  return (
    <div className="flex items-center gap-2">
      <code className="rounded-md bg-muted px-2 py-1 text-sm">example-api-key-0000</code>
      <CopyButton
        variant="ghost"
        size="icon-sm"
        value="example-api-key-0000"
        labels={{ copy: 'Copy API key' }}
      />
    </div>
  );
}
