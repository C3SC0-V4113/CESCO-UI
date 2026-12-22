'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/radix/money-field/money-field';

export default function MoneyFieldDefaultExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="money-default">Amount</FieldLabel>
      <MoneyField id="money-default" currency="USD" defaultValue={1234.5} locale="en-US" />
    </Field>
  );
}
