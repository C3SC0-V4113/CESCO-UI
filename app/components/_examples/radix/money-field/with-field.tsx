'use client';

import { useState } from 'react';

import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/radix/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function MoneyFieldWithFieldExample() {
  const [cents, setCents] = useState<number | null>(150000);
  const tooHigh = cents !== null && cents > 100000;
  return (
    <Field className="max-w-xs" data-invalid={tooHigh}>
      <FieldLabel htmlFor="money-limit">Transfer</FieldLabel>
      <MoneyField
        currency="EUR"
        locale="es-ES"
        valueUnit="minor"
        value={cents}
        onValueChange={setCents}
        max={100000}
        clampOnBlur={false}
      >
        <NumberFieldGroup>
          <NumberFieldInput
            id="money-limit"
            aria-invalid={tooHigh}
            aria-describedby={tooHigh ? 'money-limit-error' : undefined}
          />
        </NumberFieldGroup>
      </MoneyField>
      {tooHigh && <FieldError id="money-limit-error">The maximum is 1000,00 €.</FieldError>}
    </Field>
  );
}
