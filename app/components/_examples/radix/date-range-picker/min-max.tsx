'use client';

import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/field';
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
} from '@/registry/bases/radix/date-range-picker/date-range-picker';

const holidays = ['2026-06-19', '2026-07-03'];
const isHoliday = (iso: string) => holidays.includes(iso);

export default function DateRangePickerMinMaxExample() {
  return (
    <FieldSet className="max-w-md">
      <FieldLegend variant="label">Booking window</FieldLegend>
      {/* `today` is pinned so this example does not change with the calendar date. */}
      <DateRangePicker
        min="2026-06-01"
        max="2026-09-30"
        isDateDisabled={isHoliday}
        today="2026-06-15"
      >
        <DateRangePickerGroup>
          <DateRangePickerStartInput aria-describedby="booking-window-description" />
          <DateRangePickerSeparator />
          <DateRangePickerEndInput aria-describedby="booking-window-description" />
          <DateRangePickerClear />
          <DateRangePickerTrigger />
        </DateRangePickerGroup>
        <DateRangePickerContent>
          <DateRangePickerPresets />
          <DateRangePickerCalendar />
        </DateRangePickerContent>
      </DateRangePicker>
      <FieldDescription id="booking-window-description">
        Between June 1 and September 30, 2026, except June 19 and July 3. A range cannot cross an
        unavailable day, and presets that do are disabled.
      </FieldDescription>
    </FieldSet>
  );
}
