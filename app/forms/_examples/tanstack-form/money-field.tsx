'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, type FormEvent } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/base/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

const schema = z.object({
  amount: z
    .number()
    .nullable()
    .pipe(
      z
        .number({ error: 'Amount is required.' })
        .min(100, 'Enter at least $1.00.')
        .max(1000000, 'Enter at most $10,000.00.')
    ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { amount: null as number | null },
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
        <form.Field name="amount">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="money-field-tanstack-form">Amount</FieldLabel>
                <MoneyField
                  name={field.name}
                  currency="USD"
                  valueUnit="minor"
                  clampOnBlur={false}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                >
                  <NumberFieldGroup>
                    <NumberFieldInput
                      id="money-field-tanstack-form"
                      ref={controlRef}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid
                          ? 'money-field-tanstack-form-description money-field-tanstack-form-error'
                          : 'money-field-tanstack-form-description'
                      }
                    />
                  </NumberFieldGroup>
                </MoneyField>
                <FieldDescription id="money-field-tanstack-form-description">
                  Between $1.00 and $10,000.00.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="money-field-tanstack-form-error"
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
          format={(value) => `Amount submitted (${value.amount} cents)`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
