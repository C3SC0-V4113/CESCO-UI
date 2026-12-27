'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, type FormEvent } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import {
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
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
} from '@/registry/bases/base/date-range-picker/date-range-picker';

// The picker commits a partial range and an end before the start as typed, so the schema reports them.
const schema = z.object({
  trip: z
    .object({ start: z.string().nullable(), end: z.string().nullable() })
    .superRefine(({ start, end }, context) => {
      const issue = (message: string) => context.addIssue({ code: 'custom', message });
      if (start === null && end === null) issue('Choose the trip dates.');
      else if (start === null || end === null) issue('Choose both a start and an end date.');
      else if (end < start) issue('The end date must be on or after the start date.');
      else if (start < '2026-01-01') issue('Choose dates in 2026 or later.');
      else if (end > '2026-12-31') issue('Choose dates in 2026 or earlier.');
    }),
});

type Trip = z.infer<typeof schema>['trip'];

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { trip: { start: null, end: null } as Trip },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => record(schema.parse(value)),
    onSubmitInvalid: () => {
      clear();
      controlRef.current?.focus();
    },
  });
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void form.handleSubmit();
  };
  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-md">
      <FieldGroup>
        <form.Field name="trip">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            const describedBy = isInvalid
              ? 'date-range-tanstack-form-description date-range-tanstack-form-error'
              : 'date-range-tanstack-form-description';
            return (
              <FieldSet data-invalid={isInvalid}>
                <FieldLegend variant="label">Trip dates</FieldLegend>
                <DateRangePicker
                  locale="en-US"
                  min="2026-01-01"
                  max="2026-12-31"
                  startName="trip-start"
                  endName="trip-end"
                  value={field.state.value}
                  onValueChange={field.handleChange}
                >
                  <DateRangePickerGroup>
                    {/* The ref goes to the start input, so a failed submit focuses it. */}
                    <DateRangePickerStartInput
                      ref={controlRef}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={describedBy}
                    />
                    <DateRangePickerSeparator />
                    <DateRangePickerEndInput
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={describedBy}
                    />
                    <DateRangePickerClear />
                    <DateRangePickerTrigger />
                  </DateRangePickerGroup>
                  <DateRangePickerContent>
                    <DateRangePickerPresets />
                    <DateRangePickerCalendar />
                  </DateRangePickerContent>
                </DateRangePicker>
                <FieldDescription id="date-range-tanstack-form-description">
                  Format: 12/31/2026 or 2026-12-31, in 2026.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="date-range-tanstack-form-error"
                    errors={field.state.meta.errors}
                  />
                )}
              </FieldSet>
            );
          }}
        </form.Field>
        <SubmissionStatus
          result={result}
          count={count}
          format={({ trip }) => `Trip dates submitted (${trip.start} to ${trip.end})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
