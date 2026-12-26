'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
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
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { due: null },
    mode: 'onTouched',
  });
  return (
    <form
      onSubmit={(event) => {
        void form.handleSubmit(record, clear)(event);
      }}
      noValidate
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <Controller
          name="due"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="date-picker-react-hook-form">Due date</FieldLabel>
              <DatePicker
                locale="en-US"
                min="2026-01-01"
                max="2026-12-31"
                name={field.name}
                value={field.value}
                onValueChange={field.onChange}
              >
                <DatePickerGroup>
                  <DatePickerInput
                    id="date-picker-react-hook-form"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'date-picker-react-hook-form-description date-picker-react-hook-form-error'
                        : 'date-picker-react-hook-form-description'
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
              <FieldDescription id="date-picker-react-hook-form-description">
                Format: 12/31/2026 or 2026-12-31, in 2026.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="date-picker-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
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
