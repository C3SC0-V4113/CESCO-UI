'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
    mode: 'onTouched',
  });
  return (
    <form
      onSubmit={(event) => {
        void form.handleSubmit((value) => setSubmitted(value))(event);
      }}
      noValidate
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password-input-react-hook-form">Password</FieldLabel>
              <PasswordInput
                id="password-input-react-hook-form"
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-invalid={fieldState.invalid}
                aria-describedby="password-input-react-hook-form-description password-input-react-hook-form-error"
                autoComplete="new-password"
              />
              <FieldDescription id="password-input-react-hook-form-description">
                Use at least 12 characters and one number.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="password-input-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <Button type="submit">Submit</Button>
        {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
      </FieldGroup>
    </form>
  );
}
