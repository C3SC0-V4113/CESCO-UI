'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, type FormEvent } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

const schema = z.object({
  quantity: z
    .number()
    .nullable()
    .pipe(
      z
        .number({ error: 'Quantity is required.' })
        .min(1, 'Enter at least 1.')
        .max(99, 'Enter at most 99.')
    ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { quantity: null as number | null },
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
        <form.Field name="quantity">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="number-field-tanstack-form">Quantity</FieldLabel>
                <NumberField
                  clampOnBlur={false}
                  name={field.name}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                >
                  <NumberFieldGroup>
                    <NumberFieldInput
                      id="number-field-tanstack-form"
                      ref={controlRef}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid
                          ? 'number-field-tanstack-form-description number-field-tanstack-form-error'
                          : 'number-field-tanstack-form-description'
                      }
                    />
                  </NumberFieldGroup>
                </NumberField>
                <FieldDescription id="number-field-tanstack-form-description">
                  Between 1 and 99.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="number-field-tanstack-form-error"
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
          format={(value) => `Quantity submitted (${value.quantity})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
