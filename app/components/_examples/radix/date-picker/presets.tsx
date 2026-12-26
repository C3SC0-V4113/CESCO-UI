'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerPresets,
  DatePickerTrigger,
  type DatePreset,
} from '@/registry/bases/radix/date-picker/date-picker';
import { addDays, startOfWeek } from '@/registry/shared/lib/date-iso';

// A preset returns an ISO date from today, the locale and the first day of the week.
const presets: DatePreset[] = [
  { id: 'today', label: 'Today', value: ({ today }) => today },
  { id: 'tomorrow', label: 'Tomorrow', value: ({ today }) => addDays(today, 1) },
  {
    id: 'next-week',
    label: 'Next week',
    value: ({ today, weekStartsOn }) => addDays(startOfWeek(today, weekStartsOn), 7),
  },
  { id: 'in-30-days', label: 'In 30 days', value: ({ today }) => addDays(today, 30) },
];

export default function DatePickerPresetsExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="review-date">Review date</FieldLabel>
      <DatePicker>
        <DatePickerGroup>
          <DatePickerInput id="review-date" />
          <DatePickerClear />
          <DatePickerTrigger />
        </DatePickerGroup>
        <DatePickerContent>
          <DatePickerPresets presets={presets} />
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    </Field>
  );
}
