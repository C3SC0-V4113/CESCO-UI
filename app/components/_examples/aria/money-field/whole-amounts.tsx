'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/aria/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/aria/number-field/number-field';

export default function MoneyFieldWholeAmountsExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="money-whole">Budget</FieldLabel>
      <MoneyField currency="USD" allowDecimals={false} defaultValue={1500}>
        <NumberFieldGroup>
          <NumberFieldInput id="money-whole" aria-describedby="money-whole-description" />
        </NumberFieldGroup>
      </MoneyField>
      <FieldDescription id="money-whole-description">
        Whole amounts only: typing a decimal separator is rejected and decimal pastes are rejected.
      </FieldDescription>
    </Field>
  );
}
