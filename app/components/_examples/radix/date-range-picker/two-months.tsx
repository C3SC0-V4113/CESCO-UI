'use client';

import { FieldLegend, FieldSet } from '@/components/ui/field';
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

export default function DateRangePickerTwoMonthsExample() {
  return (
    <FieldSet className="max-w-md">
      <FieldLegend variant="label">Vacation</FieldLegend>
      <DateRangePicker defaultValue={{ start: '2026-12-28', end: '2027-01-04' }} locale="en-US">
        <DateRangePickerGroup>
          <DateRangePickerStartInput />
          <DateRangePickerSeparator />
          <DateRangePickerEndInput />
          <DateRangePickerClear />
          <DateRangePickerTrigger />
        </DateRangePickerGroup>
        <DateRangePickerContent>
          {/* Two months fit from the md breakpoint. Below it the calendar shows one. */}
          <DateRangePickerCalendar numberOfMonths={2} showWeekNumber />
        </DateRangePickerContent>
      </DateRangePicker>
    </FieldSet>
  );
}
