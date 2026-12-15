'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import { isValidPhoneNumber } from 'libphonenumber-js';
import * as v from 'valibot';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { PhoneInput } from '@/registry/bases/base/phone-input/phone-input';

const schema = v.object({
  phone: v.pipe(
    v.string(),
    v.nonEmpty('Phone number is required.'),
    v.check((value) => isValidPhoneNumber(value), 'Enter a valid phone number.')
  ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const form = useForm({ schema, initialInput: { phone: '' } });
  return (
    <Form
      of={form}
      onSubmit={record}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={clear}
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <FormischField of={form} path={['phone']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel htmlFor="phone-input-formisch">Phone number</FieldLabel>
              <PhoneInput
                id="phone-input-formisch"
                name={field.props.name}
                ref={field.props.ref}
                value={field.input}
                onChange={field.onChange}
                onBlur={field.props.onBlur}
                aria-invalid={field.errors !== null}
                aria-describedby={
                  field.errors !== null
                    ? 'phone-input-formisch-description phone-input-formisch-error'
                    : 'phone-input-formisch-description'
                }
              />
              <FieldDescription id="phone-input-formisch-description">
                Enter a valid phone number.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="phone-input-formisch-error"
                  errors={field.errors?.map((message) => ({ message }))}
                />
              )}
            </Field>
          )}
        </FormischField>
        <SubmissionStatus result={result} count={count}>
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </Form>
  );
}
