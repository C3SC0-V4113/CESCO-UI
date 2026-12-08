'use client';

import { useState } from 'react';

import { Field, FieldDescription } from '@/components/ui/field';
import { Label } from '@/components/ui/label';
import {
  PhoneInputCountry,
  PhoneInputNumber,
  PhoneInputRoot,
} from '@/registry/bases/radix/phone-input/phone-input';

function NumberAndCountry() {
  return (
    <div className="flex flex-col gap-2">
      <PhoneInputNumber id="phone-composed" />
      <PhoneInputCountry pinnedCountries={['SV', 'US']} />
    </div>
  );
}

export default function CompositionExample() {
  const [value, setValue] = useState('');

  return (
    <Field className="max-w-sm">
      <Label htmlFor="phone-composed">Phone number</Label>
      <PhoneInputRoot defaultCountry="SV" value={value} onChange={setValue}>
        <NumberAndCountry />
      </PhoneInputRoot>
      <FieldDescription aria-live="polite">E.164: {value || 'Enter a number'}</FieldDescription>
    </Field>
  );
}
