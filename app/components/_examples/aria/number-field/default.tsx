'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import { NumberField } from '@/registry/bases/aria/number-field/number-field';

export default function NumberFieldDefaultExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-default">Quantity</FieldLabel>
      <NumberField id="number-default" defaultValue={1} />
    </Field>
  );
}
