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

export default function DateRangePickerDefaultExample() {
  return (
    <FieldSet className="max-w-md">
      <FieldLegend variant="label">Trip dates</FieldLegend>
      <DateRangePicker>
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
  );
}
