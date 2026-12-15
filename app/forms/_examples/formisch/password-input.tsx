'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import { useState } from 'react';
import * as v from 'valibot';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { PasswordInput } from '@/registry/bases/base/password-input/password-input';

const schema = v.object({
  password: v.pipe(
    v.string(),
    v.minLength(12, 'Use at least 12 characters.'),
    v.regex(/[0-9]/, 'Include at least one number.')
  ),
});

export default function FormExample() {
  const [submitted, setSubmitted] = useState<v.InferOutput<typeof schema> | null>(null);
  const form = useForm({ schema, initialInput: { password: '' } });
  return (
    <Form of={form} onSubmit={setSubmitted} className="w-full max-w-sm">
      <FieldGroup>
        <FormischField of={form} path={['password']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel htmlFor="password-input-formisch">Password</FieldLabel>
              <PasswordInput
                id="password-input-formisch"
                name={field.props.name}
                ref={field.props.ref}
                value={field.input}
                onChange={(event) => field.onChange(event.target.value)}
                onBlur={field.props.onBlur}
                aria-invalid={field.errors !== null}
                aria-describedby={
                  field.errors !== null
                    ? 'password-input-formisch-description password-input-formisch-error'
                    : 'password-input-formisch-description'
                }
                autoComplete="new-password"
              />
              <FieldDescription id="password-input-formisch-description">
                Use at least 12 characters and one number.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="password-input-formisch-error"
                  errors={field.errors?.map((message) => ({ message }))}
                />
              )}
            </Field>
          )}
        </FormischField>
        <Button type="submit">Submit</Button>
        {submitted && (
          <p role="status" aria-label="Submitted values">
            Password submitted ({submitted.password.length} characters)
          </p>
        )}
      </FieldGroup>
    </Form>
  );
}
