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
  const [submissions, setSubmissions] = useState(0);
  const [submitted, setSubmitted] = useState<v.InferOutput<typeof schema> | null>(null);
  const form = useForm({ schema, initialInput: { password: '' } });
  function recordSubmit(value: v.InferOutput<typeof schema>) {
    setSubmitted(value);
    setSubmissions((count) => count + 1);
  }
  return (
    <Form
      of={form}
      onSubmit={recordSubmit}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={() => setSubmitted(null)}
      className="w-full max-w-sm"
    >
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
    </Form>
  );
}
