'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldMinMaxStepExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-range">Volume</FieldLabel>
      <NumberField defaultValue={10} min={0} max={100} step={5}>
        <NumberFieldGroup>
          <NumberFieldInput id="number-range" aria-describedby="number-range-description" />
        </NumberFieldGroup>
      </NumberField>
      <FieldDescription id="number-range-description">
        From 0 to 100. Out-of-range values are clamped when you leave the field.
      </FieldDescription>
    </Field>
  );
}
