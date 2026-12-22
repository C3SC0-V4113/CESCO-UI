'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/registry/bases/base/money-field/money-field';
import {
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

const schema = z.object({
  amount: z
    .number()
    .nullable()
    .pipe(
      z
        .number({ error: 'Amount is required.' })
        .min(100, 'Enter at least $1.00.')
        .max(1000000, 'Enter at most $10,000.00.')
    ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: null },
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
          name="amount"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="money-field-react-hook-form">Amount</FieldLabel>
              <MoneyField
                name={field.name}
                currency="USD"
                valueUnit="minor"
                clampOnBlur={false}
                value={field.value}
                onValueChange={field.onChange}
              >
                <NumberFieldGroup>
                  <NumberFieldInput
                    id="money-field-react-hook-form"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'money-field-react-hook-form-description money-field-react-hook-form-error'
                        : 'money-field-react-hook-form-description'
                    }
                  />
                </NumberFieldGroup>
              </MoneyField>
              <FieldDescription id="money-field-react-hook-form-description">
                Between $1.00 and $10,000.00.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="money-field-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Amount submitted (${value.amount} cents)`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
