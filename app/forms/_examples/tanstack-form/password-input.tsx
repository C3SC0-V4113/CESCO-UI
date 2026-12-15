'use client';

import { useForm } from '@tanstack/react-form';
import { useRef } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { PasswordInput } from '@/registry/bases/base/password-input/password-input';

const schema = z.object({
  password: z
    .string()
    .min(12, 'Use at least 12 characters.')
    .regex(/[0-9]/, 'Include at least one number.'),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { password: '' },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => record(value),
    onSubmitInvalid: () => {
      clear();
      controlRef.current?.focus();
    },
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      noValidate
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <form.Field name="password">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="password-input-tanstack-form">Password</FieldLabel>
                <PasswordInput
                  id="password-input-tanstack-form"
                  name={field.name}
                  ref={controlRef}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  aria-invalid={isInvalid}
                  aria-describedby={
                    isInvalid
                      ? 'password-input-tanstack-form-description password-input-tanstack-form-error'
                      : 'password-input-tanstack-form-description'
                  }
                  autoComplete="new-password"
                />
                <FieldDescription id="password-input-tanstack-form-description">
                  Use at least 12 characters and one number.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="password-input-tanstack-form-error"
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
          format={(value) => `Password submitted (${value.password.length} characters)`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
