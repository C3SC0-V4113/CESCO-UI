'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import { NumberField } from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldCurrencyExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-usd">Price</FieldLabel>
      <NumberField
        id="number-usd"
        defaultValue={1234.5}
        min={0}
        locale="en-US"
        formatOptions={{ style: 'currency', currency: 'USD' }}
      />
    </Field>
  );
}
