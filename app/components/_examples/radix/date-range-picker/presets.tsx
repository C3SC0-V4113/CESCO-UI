'use client';

import { FieldLegend, FieldSet } from '@/components/ui/field';
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerEndInput,
  DateRangePickerGroup,
  DateRangePickerPresets,
  DateRangePickerSeparator,
  DateRangePickerStartInput,
  DateRangePickerTrigger,
  getDefaultDateRangePresets,
  type DateRangePreset,
} from '@/registry/bases/radix/date-range-picker/date-range-picker';
import { addDays, startOfWeek } from '@/registry/shared/lib/date-iso';

// A preset is a label and a function of today, the locale and the first day of the week that
// returns an ISO range. Mix the built-in ones with your own.
const presets: DateRangePreset[] = [
  ...getDefaultDateRangePresets().filter(({ id }) => ['today', 'last-7-days'].includes(id)),
  {
    id: 'next-7-days',
    label: 'Next 7 days',
    value: ({ today }) => ({ start: today, end: addDays(today, 6) }),
  },
  {
    id: 'next-week',
    label: 'Next week',
    value: ({ today, weekStartsOn }) => {
      const start = addDays(startOfWeek(today, weekStartsOn), 7);
      return { start, end: addDays(start, 6) };
    },
  },
];

export default function DateRangePickerPresetsExample() {
  return (
    <FieldSet className="max-w-md">
      <FieldLegend variant="label">Report period</FieldLegend>
      <DateRangePicker>
        <DateRangePickerGroup>
          <DateRangePickerStartInput />
          <DateRangePickerSeparator />
          <DateRangePickerEndInput />
          <DateRangePickerClear />
          <DateRangePickerTrigger />
        </DateRangePickerGroup>
        <DateRangePickerContent>
          <DateRangePickerPresets presets={presets} />
          <DateRangePickerCalendar />
        </DateRangePickerContent>
      </DateRangePicker>
    </FieldSet>
  );
}
