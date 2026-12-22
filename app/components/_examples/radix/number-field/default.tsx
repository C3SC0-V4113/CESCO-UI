'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldDefaultExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-default">Quantity</FieldLabel>
      <NumberField defaultValue={1}>
        <NumberFieldGroup>
          <NumberFieldInput id="number-default" />
        </NumberFieldGroup>
      </NumberField>
    </Field>
  );
}
