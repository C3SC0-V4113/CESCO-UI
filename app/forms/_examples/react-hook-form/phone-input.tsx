'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { PhoneInput } from '@/registry/bases/base/phone-input/phone-input';

const schema = z.object({
  phone: z
    .string()
    .min(1, 'Phone number is required.')
    .refine((value) => isValidPhoneNumber(value), 'Enter a valid phone number.'),
});

export default function FormExample() {
  const [submissions, setSubmissions] = useState(0);
  const [submitted, setSubmitted] = useState<z.infer<typeof schema> | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { phone: '' },
    mode: 'onTouched',
  });
  function recordSubmit(value: z.infer<typeof schema>) {
    setSubmitted(value);
    setSubmissions((count) => count + 1);
  }
  return (
    <form
      onSubmit={(event) => {
        void form.handleSubmit(recordSubmit, () => setSubmitted(null))(event);
      }}
      noValidate
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <Controller
          name="phone"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="phone-input-react-hook-form">Phone number</FieldLabel>
              <PhoneInput
                id="phone-input-react-hook-form"
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid
                    ? 'phone-input-react-hook-form-description phone-input-react-hook-form-error'
                    : 'phone-input-react-hook-form-description'
                }
              />
              <FieldDescription id="phone-input-react-hook-form-description">
                Enter a valid phone number.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="phone-input-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <p role="status" aria-label="Form status" className="sr-only">
          {submitted ? `Form submitted successfully (submission ${submissions}).` : ''}
        </p>
        <Button type="submit">Submit</Button>
        {submitted && (
          <figure aria-label="Submitted values">
            <pre>{JSON.stringify(submitted, null, 2)}</pre>
          </figure>
        )}
      </FieldGroup>
    </form>
  );
}
