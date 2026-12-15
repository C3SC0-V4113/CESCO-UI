'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { z } from 'zod';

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
  const [submissions, setSubmissions] = useState(0);
  const [submitted, setSubmitted] = useState<z.infer<typeof schema> | null>(null);
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { password: '' },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => recordSubmit(value),
    onSubmitInvalid: () => {
      setSubmitted(null);
      controlRef.current?.focus();
    },
  });
  function recordSubmit(value: z.infer<typeof schema>) {
    setSubmitted(value);
    setSubmissions((count) => count + 1);
  }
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
        <p role="status" aria-label="Form status" className="sr-only">
          {submitted ? `Form submitted successfully (submission ${submissions}).` : ''}
        </p>
        <Button type="submit">Submit</Button>
        {submitted && (
          <figure aria-label="Submitted values">
            <pre>{`Password submitted (${submitted.password.length} characters)`}</pre>
          </figure>
        )}
      </FieldGroup>
    </form>
  );
}
