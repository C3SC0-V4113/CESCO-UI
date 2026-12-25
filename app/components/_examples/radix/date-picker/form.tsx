'use client';

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerTrigger,
} from '@/registry/bases/radix/date-picker/date-picker';

export default function DatePickerFormExample() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(String(new FormData(event.currentTarget).get('due')));
  };
  return (
    <form onSubmit={handleSubmit} onReset={() => setSubmitted(null)} className="max-w-xs">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="form-due-date">Due date</FieldLabel>
          {/* The hidden input named "due" submits the ISO value, not the visible text. */}
          <DatePicker name="due" defaultValue="2026-12-31" locale="en-US">
            <DatePickerGroup>
              <DatePickerInput id="form-due-date" />
              <DatePickerClear />
              <DatePickerTrigger />
            </DatePickerGroup>
            <DatePickerContent>
              <DatePickerCalendar />
            </DatePickerContent>
          </DatePicker>
        </Field>
        <div className="flex gap-2">
          <Button type="submit">Submit</Button>
          <Button type="reset" variant="outline">
            Reset
          </Button>
        </div>
        {submitted !== null && (
          <p role="status" className="text-sm text-muted-foreground">
            Submitted due = {submitted === '' ? '(empty)' : submitted}
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
