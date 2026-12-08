'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import {
  PhoneInputCountry,
  PhoneInputNumber,
  PhoneInputRoot,
} from '@/registry/bases/radix/phone-input/phone-input';

export default function CompositionExample() {
  return (
    <Field className="max-w-sm">
      <FieldLabel htmlFor="phone-composed">Phone number</FieldLabel>
      <PhoneInputRoot defaultCountry="SV">
        <PhoneInputNumber id="phone-composed" />
        <PhoneInputCountry pinnedCountries={['SV', 'US']} />
      </PhoneInputRoot>
    </Field>
  );
}
