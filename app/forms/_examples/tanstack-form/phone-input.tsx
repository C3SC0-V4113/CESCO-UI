'use client';

import { useForm } from '@tanstack/react-form';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { useRef } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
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
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { phone: '' },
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
        <form.Field name="phone">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="phone-input-tanstack-form">Phone number</FieldLabel>
                <PhoneInput
                  id="phone-input-tanstack-form"
                  name={field.name}
                  ref={controlRef}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  aria-invalid={isInvalid}
                  aria-describedby={
                    isInvalid
                      ? 'phone-input-tanstack-form-description phone-input-tanstack-form-error'
                      : 'phone-input-tanstack-form-description'
                  }
                />
                <FieldDescription id="phone-input-tanstack-form-description">
                  Enter a valid phone number.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="phone-input-tanstack-form-error"
                    errors={field.state.meta.errors}
                  />
                )}
              </Field>
            );
          }}
        </form.Field>
        <SubmissionStatus result={result} count={count}>
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
