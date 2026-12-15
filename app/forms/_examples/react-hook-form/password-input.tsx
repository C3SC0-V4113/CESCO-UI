'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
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
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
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
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password-input-react-hook-form">Password</FieldLabel>
              <PasswordInput
                id="password-input-react-hook-form"
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid
                    ? 'password-input-react-hook-form-description password-input-react-hook-form-error'
                    : 'password-input-react-hook-form-description'
                }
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
