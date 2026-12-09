'use client';

import { useState } from 'react';

import { Label } from '@/components/ui/label';
import { PhoneInputNumber, PhoneInputRoot } from '@/registry/bases/radix/phone-input/phone-input';

export default function WithoutCountryPickerExample() {
  const [value, setValue] = useState('');

  return (
    <div className="grid max-w-sm gap-3">
      <Label htmlFor="phone-fixed-country">Phone number</Label>
      <PhoneInputRoot defaultCountry="SV" value={value} onChange={setValue}>
        <PhoneInputNumber id="phone-fixed-country" />
      </PhoneInputRoot>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        E.164: {value || 'Enter a number'}
      </p>
    </div>
  );
}
