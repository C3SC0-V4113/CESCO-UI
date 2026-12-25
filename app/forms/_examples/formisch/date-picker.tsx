'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import * as v from 'valibot';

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

const schema = v.object({
  due: v.pipe(
    v.nullable(v.string()),
    v.string('Due date is required.'),
    v.minValue('2026-01-01', 'Choose a date in 2026 or later.'),
    v.maxValue('2026-12-31', 'Choose a date in 2026 or earlier.')
  ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const form = useForm({ schema, initialInput: { due: null } });
  return (
    <Form
      of={form}
      onSubmit={record}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={clear}
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <FormischField of={form} path={['due']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel htmlFor="date-picker-formisch">Due date</FieldLabel>
              <DatePicker
                locale="en-US"
                min="2026-01-01"
                max="2026-12-31"
                name={field.props.name}
                value={field.input}
                onValueChange={field.onChange}
              >
                <DatePickerGroup>
                  <DatePickerInput
                    id="date-picker-formisch"
                    ref={field.props.ref}
                    onBlur={field.props.onBlur}
                    aria-invalid={field.errors !== null}
                    aria-describedby={
                      field.errors !== null
                        ? 'date-picker-formisch-description date-picker-formisch-error'
                        : 'date-picker-formisch-description'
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
              <FieldDescription id="date-picker-formisch-description">
                Format: 12/31/2026 or 2026-12-31, in 2026.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="date-picker-formisch-error"
                  errors={field.errors?.map((message) => ({ message }))}
                />
              )}
            </Field>
          )}
        </FormischField>
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Due date submitted (${value.due})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </Form>
  );
}
