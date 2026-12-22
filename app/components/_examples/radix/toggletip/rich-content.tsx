'use client';

import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';

export default function RichContentExample() {
  return (
    <Toggletip>
      <ToggletipTrigger label="About the retention period" />
      <ToggletipContent announcement="Backups are kept for 30 days, then deleted.">
        <p>
          Backups are kept for <strong>30 days</strong>, then deleted.
        </p>
      </ToggletipContent>
    </Toggletip>
  );
}
