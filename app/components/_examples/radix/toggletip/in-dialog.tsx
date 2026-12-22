'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';

function VatNumberHint() {
  return (
    <Toggletip>
      <ToggletipTrigger label="About the VAT number" />
      <ToggletipContent>Escape closes this tip first, then the dialog.</ToggletipContent>
    </Toggletip>
  );
}

export default function InDialogExample() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Billing details</DialogTrigger>
      <DialogContent aria-label="Billing details">
        <VatNumberHint />
      </DialogContent>
    </Dialog>
  );
}
