'use client';

import { useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerTrigger,
} from '@/registry/bases/radix/date-picker/date-picker';

export default function DatePickerWithFieldExample() {
  const [value, setValue] = useState<string | null>('2027-03-01');
  const invalid = value !== null && value > '2026-12-31';
  return (
    <Field className="max-w-xs" data-invalid={invalid}>
      <FieldLabel htmlFor="start-date">Start date</FieldLabel>
      <DatePicker value={value} onValueChange={setValue} locale="en-US">
        <DatePickerGroup>
          <DatePickerInput
            id="start-date"
            aria-invalid={invalid}
            aria-describedby={
              invalid ? 'start-date-description start-date-error' : 'start-date-description'
            }
          />
          <DatePickerClear />
          <DatePickerTrigger aria-label="Choose start date" />
        </DatePickerGroup>
        <DatePickerContent aria-label="Choose start date">
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
      <FieldDescription id="start-date-description">
        Format: 12/31/2026 or 2026-12-31. Press Alt and Down Arrow to open the calendar.
      </FieldDescription>
      {invalid && <FieldError id="start-date-error">Choose a date in 2026 or earlier.</FieldError>}
    </Field>
  );
}
