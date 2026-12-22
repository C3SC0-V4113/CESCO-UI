'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from '@/registry/bases/base/number-field/number-field';

const schema = z.object({
  quantity: z
    .number()
    .nullable()
    .pipe(
      z
        .number({ error: 'Quantity is required.' })
        .min(1, 'Enter at least 1.')
        .max(99, 'Enter at most 99.')
    ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: null },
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
          name="quantity"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="number-field-react-hook-form">Quantity</FieldLabel>
              <NumberField
                clampOnBlur={false}
                name={field.name}
                value={field.value}
                onValueChange={field.onChange}
              >
                <NumberFieldGroup>
                  <NumberFieldInput
                    id="number-field-react-hook-form"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'number-field-react-hook-form-description number-field-react-hook-form-error'
                        : 'number-field-react-hook-form-description'
                    }
                  />
                </NumberFieldGroup>
              </NumberField>
              <FieldDescription id="number-field-react-hook-form-description">
                Between 1 and 99.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="number-field-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Quantity submitted (${value.quantity})`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
