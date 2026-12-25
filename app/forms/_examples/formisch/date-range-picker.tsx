'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import * as v from 'valibot';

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
const schema = v.object({
  trip: v.pipe(
    v.object({ start: v.nullable(v.string()), end: v.nullable(v.string()) }),
    v.rawCheck(({ dataset, addIssue }) => {
      if (!dataset.typed) return;
      const { start, end } = dataset.value;
      const issue = (message: string) => addIssue({ message });
      if (start === null && end === null) issue('Choose the trip dates.');
      else if (start === null || end === null) issue('Choose both a start and an end date.');
      else if (end < start) issue('The end date must be on or after the start date.');
      else if (start < '2026-01-01') issue('Choose dates in 2026 or later.');
      else if (end > '2026-12-31') issue('Choose dates in 2026 or earlier.');
    })
  ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const form = useForm({ schema, initialInput: { trip: { start: null, end: null } } });
  return (
    <Form
      of={form}
      onSubmit={record}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={clear}
      className="w-full max-w-md"
    >
      <FieldGroup>
        <FormischField of={form} path={['trip']}>
          {(field) => {
            const describedBy =
              field.errors !== null
                ? 'date-range-formisch-description date-range-formisch-error'
                : 'date-range-formisch-description';
            return (
              <FieldSet data-invalid={field.errors !== null}>
                <FieldLegend variant="label">Trip dates</FieldLegend>
                <DateRangePicker
                  locale="en-US"
                  min="2026-01-01"
                  max="2026-12-31"
                  startName="trip-start"
                  endName="trip-end"
                  // Formisch types the input of an object field as partial.
                  value={{ start: field.input.start ?? null, end: field.input.end ?? null }}
                  onValueChange={field.onChange}
                >
                  <DateRangePickerGroup>
                    {/* The field ref goes to the start input, so a failed submit focuses it. */}
                    <DateRangePickerStartInput
                      ref={field.props.ref}
                      onBlur={field.props.onBlur}
                      aria-invalid={field.errors !== null}
                      aria-describedby={describedBy}
                    />
                    <DateRangePickerSeparator />
                    <DateRangePickerEndInput
                      onBlur={field.props.onBlur}
                      aria-invalid={field.errors !== null}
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
                <FieldDescription id="date-range-formisch-description">
                  Format: 12/31/2026 or 2026-12-31, in 2026.
                </FieldDescription>
                {field.errors !== null && (
                  <FieldError
                    id="date-range-formisch-error"
                    errors={field.errors?.map((message) => ({ message }))}
                  />
                )}
              </FieldSet>
            );
          }}
        </FormischField>
        <SubmissionStatus
          result={result}
          count={count}
          format={({ trip }) => `Trip dates submitted (${trip.start} to ${trip.end})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </Form>
  );
}
