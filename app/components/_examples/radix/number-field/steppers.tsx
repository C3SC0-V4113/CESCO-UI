'use client';

import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldSteppersExample() {
  return (
    <NumberField id="number-guests" defaultValue={2} min={1} max={12} className="max-w-xs">
      <NumberFieldGroup>
        <NumberFieldDecrement aria-label="Fewer guests" />
        <NumberFieldInput aria-label="Guests" className="text-center" />
        <NumberFieldIncrement aria-label="More guests" />
      </NumberFieldGroup>
    </NumberField>
  );
}
