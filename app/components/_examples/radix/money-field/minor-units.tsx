'use client';

import { useState } from 'react';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/radix/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/radix/number-field/number-field';

export default function MoneyFieldMinorUnitsExample() {
  const [cents, setCents] = useState<number | null>(123450);
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="money-minor">Total</FieldLabel>
      <MoneyField currency="USD" valueUnit="minor" value={cents} onValueChange={setCents}>
        <NumberFieldGroup>
          <NumberFieldInput id="money-minor" aria-describedby="money-minor-description" />
        </NumberFieldGroup>
      </MoneyField>
      <FieldDescription id="money-minor-description">
        Stored value: {cents === null ? 'empty' : `${cents} cents`}
      </FieldDescription>
    </Field>
  );
}
