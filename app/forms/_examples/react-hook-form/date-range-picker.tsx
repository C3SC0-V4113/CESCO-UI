'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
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

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { trip: { start: null, end: null } },
    mode: 'onTouched',
  });
  return (
    <form
      onSubmit={(event) => {
        void form.handleSubmit(record, clear)(event);
      }}
      noValidate
      className="w-full max-w-md"
    >
      <FieldGroup>
        <Controller
          name="trip"
          control={form.control}
          render={({ field, fieldState }) => (
            <FieldSet data-invalid={fieldState.invalid}>
              <FieldLegend variant="label">Trip dates</FieldLegend>
              <DateRangePicker
                locale="en-US"
                min="2026-01-01"
                max="2026-12-31"
                startName="trip-start"
                endName="trip-end"
                value={field.value}
                onValueChange={field.onChange}
              >
                <DateRangePickerGroup>
                  {/* The field ref goes to the start input, so a failed submit focuses it. */}
                  <DateRangePickerStartInput
                    ref={field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'date-range-react-hook-form-description date-range-react-hook-form-error'
                        : 'date-range-react-hook-form-description'
                    }
                  />
                  <DateRangePickerSeparator />
                  <DateRangePickerEndInput
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'date-range-react-hook-form-description date-range-react-hook-form-error'
                        : 'date-range-react-hook-form-description'
                    }
                  />
                  <DateRangePickerClear />
                  <DateRangePickerTrigger />
                </DateRangePickerGroup>
                <DateRangePickerContent>
                  <DateRangePickerPresets />
                  <DateRangePickerCalendar />
                </DateRangePickerContent>
              </DateRangePicker>
              <FieldDescription id="date-range-react-hook-form-description">
                Format: 12/31/2026 or 2026-12-31, in 2026.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="date-range-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </FieldSet>
          )}
        />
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
