'use client';

import { CopyButton } from '@/registry/bases/radix/copy-button/copy-button';

export default function AnimationExample() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton value="auto" animation="auto" labels={{ copy: 'Copy (auto)' }} />
      <CopyButton value="always" animation="always" labels={{ copy: 'Copy (always)' }} />
      <CopyButton value="none" animation="none" labels={{ copy: 'Copy (none)' }} />
    </div>
  );
}
