'use client';

import {
  NumberField,
  NumberFieldAddon,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldUnitsExample() {
  return (
    <NumberField defaultValue={2.5} min={0} className="max-w-xs">
      <NumberFieldGroup>
        <NumberFieldInput aria-label="Weight" />
        <NumberFieldAddon align="inline-end">kg</NumberFieldAddon>
      </NumberFieldGroup>
    </NumberField>
  );
}
