'use client';

import { useState } from 'react';

import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/radix/money-field/money-field';

export default function MoneyFieldWithFieldExample() {
  const [cents, setCents] = useState<number | null>(150000);
  const tooHigh = cents !== null && cents > 100000;
  return (
    <Field className="max-w-xs" data-invalid={tooHigh}>
      <FieldLabel htmlFor="money-limit">Transfer</FieldLabel>
      <MoneyField
        id="money-limit"
        currency="EUR"
        valueUnit="minor"
        value={cents}
        onValueChange={setCents}
        locale="es-ES"
        max={100000}
        clampOnBlur={false}
        inputProps={{
          'aria-invalid': tooHigh,
          'aria-describedby': tooHigh ? 'money-limit-error' : undefined,
        }}
      />
      {tooHigh && <FieldError id="money-limit-error">The maximum is 1000,00 EUR.</FieldError>}
    </Field>
  );
}
