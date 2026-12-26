'use client';

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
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
} from '@/registry/bases/radix/date-range-picker/date-range-picker';

export default function DateRangePickerFormExample() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitted(
      `trip-start = ${String(data.get('trip-start'))}, trip-end = ${String(data.get('trip-end'))}`
    );
  };
  return (
    <form onSubmit={handleSubmit} onReset={() => setSubmitted(null)} className="max-w-md">
      <FieldGroup>
        <FieldSet>
          <FieldLegend variant="label">Trip dates</FieldLegend>
          {/* Two hidden inputs, named by startName and endName, submit the ISO dates. */}
          <DateRangePicker
            startName="trip-start"
            endName="trip-end"
            defaultValue={{ start: '2026-12-28', end: '2027-01-04' }}
            locale="en-US"
          >
            <DateRangePickerGroup>
              <DateRangePickerStartInput />
              <DateRangePickerSeparator />
              <DateRangePickerEndInput />
              <DateRangePickerClear />
              <DateRangePickerTrigger />
            </DateRangePickerGroup>
            <DateRangePickerContent>
              <DateRangePickerCalendar />
            </DateRangePickerContent>
          </DateRangePicker>
        </FieldSet>
        <div className="flex gap-2">
          <Button type="submit">Submit</Button>
          <Button type="reset" variant="outline">
            Reset
          </Button>
        </div>
        {submitted !== null && (
          <p role="status" className="text-sm text-muted-foreground">
            Submitted {submitted}
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
