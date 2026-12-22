'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import * as v from 'valibot';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

const schema = v.object({
  quantity: v.pipe(
    v.nullable(v.number()),
    v.number('Quantity is required.'),
    v.minValue(1, 'Enter at least 1.'),
    v.maxValue(99, 'Enter at most 99.')
  ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const form = useForm({ schema, initialInput: { quantity: null } });
  return (
    <Form
      of={form}
      onSubmit={record}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={clear}
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <FormischField of={form} path={['quantity']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel htmlFor="number-field-formisch">Quantity</FieldLabel>
              <NumberField
                clampOnBlur={false}
                name={field.props.name}
                value={field.input}
                onValueChange={field.onChange}
              >
                <NumberFieldGroup>
                  <NumberFieldInput
                    id="number-field-formisch"
                    ref={field.props.ref}
                    onBlur={field.props.onBlur}
                    aria-invalid={field.errors !== null}
                    aria-describedby={
                      field.errors !== null
                        ? 'number-field-formisch-description number-field-formisch-error'
                        : 'number-field-formisch-description'
                    }
                  />
                </NumberFieldGroup>
              </NumberField>
              <FieldDescription id="number-field-formisch-description">
                Between 1 and 99.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="number-field-formisch-error"
                  errors={field.errors?.map((message) => ({ message }))}
                />
              )}
            </Field>
          )}
        </FormischField>
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Quantity submitted (${value.quantity})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </Form>
  );
}
