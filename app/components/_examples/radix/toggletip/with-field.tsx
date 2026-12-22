'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';

export default function WithFieldExample() {
  return (
    <Field className="max-w-sm">
      <div className="flex items-center gap-1">
        <FieldLabel htmlFor="toggletip-tax-id">Tax ID</FieldLabel>
        <Toggletip>
          <ToggletipTrigger label="About the tax ID" />
          <ToggletipContent align="start">
            Your VAT or EIN number, without spaces or dashes.
          </ToggletipContent>
        </Toggletip>
      </div>
      <Input id="toggletip-tax-id" autoComplete="off" />
    </Field>
  );
}
