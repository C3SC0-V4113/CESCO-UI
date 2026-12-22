'use client';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldWithFieldExample() {
  return (
    <Field className="max-w-xs" data-invalid>
      <FieldLabel htmlFor="seats">Seats</FieldLabel>
      <NumberField defaultValue={0} min={1} clampOnBlur={false}>
        <NumberFieldGroup>
          <NumberFieldInput
            id="seats"
            aria-invalid
            aria-describedby="seats-description seats-error"
          />
        </NumberFieldGroup>
      </NumberField>
      <FieldDescription id="seats-description">
        With clampOnBlur off the value stays as typed so your validation can explain the problem.
      </FieldDescription>
      <FieldError id="seats-error">Enter at least 1 seat.</FieldError>
    </Field>
  );
}
