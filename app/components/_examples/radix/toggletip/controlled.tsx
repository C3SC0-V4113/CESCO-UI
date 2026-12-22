'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';

export default function ControlledExample() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <Toggletip open={isOpen} onOpenChange={setIsOpen}>
        <ToggletipTrigger />
        <ToggletipContent>
          Controlled from the outside; it stays open until closed.
        </ToggletipContent>
      </Toggletip>
      <Button variant="outline" size="sm" onClick={() => setIsOpen(true)}>
        Show tip
      </Button>
    </div>
  );
}
