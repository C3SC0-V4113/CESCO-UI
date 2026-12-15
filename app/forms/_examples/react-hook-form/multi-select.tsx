'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  MultiSelectRoot,
  MultiSelectChips,
  MultiSelectChipList,
  MultiSelectInput,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectList,
  MultiSelectItem,
} from '@/registry/bases/base/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

const schema = z.object({
  teams: z
    .array(z.string())
    .min(1, 'Select at least one team.')
    .max(3, 'Select at most three teams.'),
});

export default function FormExample() {
  const [submissions, setSubmissions] = useState(0);
  const [submitted, setSubmitted] = useState<z.infer<typeof schema> | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { teams: [] as string[] },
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
          name="teams"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel
                id="multi-select-react-hook-form-label"
                htmlFor="multi-select-react-hook-form"
              >
                Teams
              </FieldLabel>
              <MultiSelectRoot
                options={options}
                name={field.name}
                value={field.value}
                onValueChange={field.onChange}
                invalid={fieldState.invalid}
              >
                <MultiSelectChips>
                  <MultiSelectChipList />
                  <MultiSelectInput
                    ref={field.ref}
                    id="multi-select-react-hook-form"
                    aria-labelledby="multi-select-react-hook-form-label"
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'multi-select-react-hook-form-description multi-select-react-hook-form-error'
                        : 'multi-select-react-hook-form-description'
                    }
                  />
                </MultiSelectChips>
                <MultiSelectContent>
                  <MultiSelectEmpty />
                  <MultiSelectList>
                    {(option) => <MultiSelectItem key={option.value} option={option} />}
                  </MultiSelectList>
                </MultiSelectContent>
              </MultiSelectRoot>
              <FieldDescription id="multi-select-react-hook-form-description">
                Select between one and three teams.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="multi-select-react-hook-form-error" errors={[fieldState.error]} />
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
