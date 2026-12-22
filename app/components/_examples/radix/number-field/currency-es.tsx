'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { NumberField } from '@/registry/bases/radix/number-field/number-field';

export default function NumberFieldCurrencyEsExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="number-eur">Precio</FieldLabel>
      <NumberField
        id="number-eur"
        defaultValue={12345.5}
        locale="es-ES"
        formatOptions={{ style: 'currency', currency: 'EUR' }}
        inputProps={{ 'aria-describedby': 'number-eur-description' }}
      />
      <FieldDescription id="number-eur-description">
        Paste 1.234,50 to fill it. Text such as 1,234.50 is not read as a Spanish number.
      </FieldDescription>
    </Field>
  );
}
