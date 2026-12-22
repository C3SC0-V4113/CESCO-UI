'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { NumberField } from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldPercentExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-percent">Discount</FieldLabel>
      <NumberField
        id="number-percent"
        defaultValue={0.15}
        min={0}
        max={1}
        step={0.01}
        formatOptions={{ style: 'percent' }}
        inputProps={{ 'aria-describedby': 'number-percent-description' }}
      />
      <FieldDescription id="number-percent-description">
        Percent follows Intl scaling: 0.15 is shown and edited as 15%.
      </FieldDescription>
    </Field>
  );
}
