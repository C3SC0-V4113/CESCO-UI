'use client';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { NumberField } from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldWithFieldExample() {
  return (
    <Field className="max-w-xs" data-invalid>
      <FieldLabel htmlFor="number-field-invalid">Seats</FieldLabel>
      <NumberField
        id="number-field-invalid"
        defaultValue={0}
        min={1}
        clampOnBlur={false}
        inputProps={{
          'aria-invalid': true,
          'aria-describedby': 'number-field-invalid-description number-field-invalid-error',
        }}
      />
      <FieldDescription id="number-field-invalid-description">
        With clampOnBlur off the value stays as typed so your validation can explain the problem.
      </FieldDescription>
      <FieldError id="number-field-invalid-error">Enter at least 1 seat.</FieldError>
    </Field>
  );
}
