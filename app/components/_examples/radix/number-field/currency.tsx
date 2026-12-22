'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldCurrencyExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-usd">Price</FieldLabel>
      <NumberField
        defaultValue={1234.5}
        min={0}
        formatOptions={{ style: 'currency', currency: 'USD' }}
      >
        <NumberFieldGroup>
          <NumberFieldInput id="number-usd" />
        </NumberFieldGroup>
      </NumberField>
    </Field>
  );
}
