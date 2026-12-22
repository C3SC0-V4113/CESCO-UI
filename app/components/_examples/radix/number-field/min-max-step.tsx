'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { NumberField } from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldMinMaxStepExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-range">Volume</FieldLabel>
      <NumberField
        id="number-range"
        defaultValue={10}
        min={0}
        max={100}
        step={5}
        inputProps={{ 'aria-describedby': 'number-range-description' }}
      />
      <FieldDescription id="number-range-description">
        From 0 to 100. Out-of-range values are clamped when you leave the field.
      </FieldDescription>
    </Field>
  );
}
