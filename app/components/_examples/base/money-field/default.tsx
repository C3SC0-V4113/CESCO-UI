'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/base/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

export default function MoneyFieldDefaultExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="money-default">Amount</FieldLabel>
      <MoneyField currency="USD" defaultValue={1234.5}>
        <NumberFieldGroup>
          <NumberFieldInput id="money-default" />
        </NumberFieldGroup>
      </MoneyField>
    </Field>
  );
}
