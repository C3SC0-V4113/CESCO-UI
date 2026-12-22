'use client';

import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/aria/toggletip/toggletip';
import { Button } from '@/registry/bases/aria/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/registry/bases/aria/ui/dialog';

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
    <DialogTrigger>
      <Button variant="outline">Billing details</Button>
      <Dialog>
        <DialogTitle>Billing details</DialogTitle>
        <DialogDescription>Check the VAT number before you save.</DialogDescription>
        <VatNumberHint />
      </Dialog>
    </DialogTrigger>
  );
}
