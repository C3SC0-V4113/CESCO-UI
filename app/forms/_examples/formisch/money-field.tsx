'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import * as v from 'valibot';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/base/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

const schema = v.object({
  amount: v.pipe(
    v.nullable(v.number()),
    v.number('Amount is required.'),
    v.minValue(100, 'Enter at least $1.00.'),
    v.maxValue(1000000, 'Enter at most $10,000.00.')
  ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const form = useForm({ schema, initialInput: { amount: null } });
  return (
    <Form
      of={form}
      onSubmit={record}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={clear}
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <FormischField of={form} path={['amount']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel htmlFor="money-field-formisch">Amount</FieldLabel>
              <MoneyField
                name={field.props.name}
                currency="USD"
                valueUnit="minor"
                clampOnBlur={false}
                value={field.input}
                onValueChange={field.onChange}
              >
                <NumberFieldGroup>
                  <NumberFieldInput
                    id="money-field-formisch"
                    ref={field.props.ref}
                    onBlur={field.props.onBlur}
                    aria-invalid={field.errors !== null}
                    aria-describedby={
                      field.errors !== null
                        ? 'money-field-formisch-description money-field-formisch-error'
                        : 'money-field-formisch-description'
                    }
                  />
                </NumberFieldGroup>
              </MoneyField>
              <FieldDescription id="money-field-formisch-description">
                Between $1.00 and $10,000.00.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="money-field-formisch-error"
                  errors={field.errors?.map((message) => ({ message }))}
                />
              )}
            </Field>
          )}
        </FormischField>
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Amount submitted (${value.amount} cents)`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </Form>
  );
}
