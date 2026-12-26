'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerTrigger,
} from '@/registry/bases/radix/date-picker/date-picker';

export default function DatePickerDefaultExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="due-date">Due date</FieldLabel>
      <DatePicker>
        <DatePickerGroup>
          <DatePickerInput id="due-date" />
          <DatePickerClear />
          <DatePickerTrigger />
        </DatePickerGroup>
        <DatePickerContent>
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    </Field>
  );
}
