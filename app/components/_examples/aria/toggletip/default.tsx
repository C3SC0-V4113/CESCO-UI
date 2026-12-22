'use client';

import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/aria/toggletip/toggletip';

export default function DefaultExample() {
  return (
    <Toggletip>
      <ToggletipTrigger />
      <ToggletipContent>Shown as it appears on your card statement.</ToggletipContent>
    </Toggletip>
  );
}
