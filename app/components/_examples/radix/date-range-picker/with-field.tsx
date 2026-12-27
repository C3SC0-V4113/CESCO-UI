'use client';

import { useState } from 'react';

import { FieldDescription, FieldError, FieldLegend, FieldSet } from '@/components/ui/field';
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerEndInput,
  DateRangePickerGroup,
  DateRangePickerSeparator,
  DateRangePickerStartInput,
  DateRangePickerTrigger,
  type DateRangeValue,
} from '@/registry/bases/radix/date-range-picker/date-range-picker';

// The schema is yours: the picker commits a partial range or an end before the start as typed.
function getError({ start, end }: DateRangeValue) {
  if ((start === null) !== (end === null)) return 'Choose both a start and an end date.';
  if (start !== null && end !== null && end < start) {
    return 'The end date must be on or after the start date.';
  }
  return null;
}

export default function DateRangePickerWithFieldExample() {
  const [value, setValue] = useState<DateRangeValue>({ start: '2027-03-01', end: '2027-03-05' });
  const error = getError(value);
  const invalid = error !== null;
  // Both inputs share the description and the error, so each one announces them.
  const describedBy = invalid
    ? 'stay-dates-description stay-dates-error'
    : 'stay-dates-description';
  return (
    <FieldSet className="max-w-md" data-invalid={invalid}>
      <FieldLegend variant="label">Stay dates</FieldLegend>
      <DateRangePicker value={value} onValueChange={setValue} locale="en-US">
        <DateRangePickerGroup>
          <DateRangePickerStartInput
            aria-label="Check-in date"
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
          <DateRangePickerSeparator />
          <DateRangePickerEndInput
            aria-label="Check-out date"
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
          <DateRangePickerClear />
          <DateRangePickerTrigger aria-label="Choose stay dates" />
        </DateRangePickerGroup>
        <DateRangePickerContent aria-label="Choose stay dates">
          <DateRangePickerCalendar />
        </DateRangePickerContent>
      </DateRangePicker>
      <FieldDescription id="stay-dates-description">
        Format: 12/31/2026 or 2026-12-31. Check-out cannot be before check-in.
      </FieldDescription>
      {invalid && <FieldError id="stay-dates-error">{error}</FieldError>}
    </FieldSet>
  );
}
