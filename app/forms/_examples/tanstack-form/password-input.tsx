'use client';

import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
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
  const [submitted, setSubmitted] = useState<z.infer<typeof schema> | null>(null);
  const form = useForm({
    defaultValues: { password: '' },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => setSubmitted(value),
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
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  aria-invalid={isInvalid}
                  aria-describedby="password-input-tanstack-form-description password-input-tanstack-form-error"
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
        <Button type="submit">Submit</Button>
        {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
      </FieldGroup>
    </form>
  );
}
