'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerPresets,
  DatePickerTrigger,
} from '@/registry/bases/radix/date-picker/date-picker';
import { dayOfWeek } from '@/registry/shared/lib/date-iso';

const isWeekend = (iso: string) => [0, 6].includes(dayOfWeek(iso));

export default function DatePickerMinMaxExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="delivery-date">Delivery date</FieldLabel>
      {/* `today` is pinned so this example does not change with the calendar date. */}
      <DatePicker min="2026-06-01" max="2026-09-30" isDateDisabled={isWeekend} today="2026-06-15">
        <DatePickerGroup>
          <DatePickerInput id="delivery-date" aria-describedby="delivery-date-description" />
          <DatePickerClear />
          <DatePickerTrigger />
        </DatePickerGroup>
        <DatePickerContent>
          <DatePickerPresets />
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
      <FieldDescription id="delivery-date-description">
        Between June 1 and September 30, 2026, on weekdays. Presets and days that are not allowed
        are disabled.
      </FieldDescription>
    </Field>
  );
}
