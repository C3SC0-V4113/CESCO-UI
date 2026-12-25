'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, type FormEvent } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerPresets,
  DatePickerTrigger,
} from '@/registry/bases/base/date-picker/date-picker';

const schema = z.object({
  due: z
    .string()
    .nullable()
    .pipe(
      z
        .string({ error: 'Due date is required.' })
        .refine((value) => value >= '2026-01-01', 'Choose a date in 2026 or later.')
        .refine((value) => value <= '2026-12-31', 'Choose a date in 2026 or earlier.')
    ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { due: null as string | null },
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
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-sm">
      <FieldGroup>
        <form.Field name="due">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="date-picker-tanstack-form">Due date</FieldLabel>
                <DatePicker
                  locale="en-US"
                  min="2026-01-01"
                  max="2026-12-31"
                  name={field.name}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                >
                  <DatePickerGroup>
                    <DatePickerInput
                      id="date-picker-tanstack-form"
                      ref={controlRef}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid
                          ? 'date-picker-tanstack-form-description date-picker-tanstack-form-error'
                          : 'date-picker-tanstack-form-description'
                      }
                    />
                    <DatePickerClear />
                    <DatePickerTrigger />
                  </DatePickerGroup>
                  <DatePickerContent>
                    <DatePickerPresets />
                    <DatePickerCalendar />
                  </DatePickerContent>
                </DatePicker>
                <FieldDescription id="date-picker-tanstack-form-description">
                  Format: 12/31/2026 or 2026-12-31, in 2026.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="date-picker-tanstack-form-error"
                    errors={field.state.meta.errors}
                  />
                )}
              </Field>
            );
          }}
        </form.Field>
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Due date submitted (${value.due})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
