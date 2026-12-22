'use client';

import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';
import { Button } from '@/registry/bases/radix/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/registry/bases/radix/ui/dialog';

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
      <DialogTrigger asChild>
        <Button variant="outline">Billing details</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Billing details</DialogTitle>
        <DialogDescription>Check the VAT number before you save.</DialogDescription>
        <VatNumberHint />
      </DialogContent>
    </Dialog>
  );
}
