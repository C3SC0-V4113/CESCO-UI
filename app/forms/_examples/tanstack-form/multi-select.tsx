'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, useState } from 'react';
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

import type { FormEvent } from 'react';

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
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { teams: [] as string[] },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => recordSubmit(value),
    onSubmitInvalid: () => {
      setSubmitted(null);
      controlRef.current?.focus();
    },
  });
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void form.handleSubmit();
  }
  function recordSubmit(value: z.infer<typeof schema>) {
    setSubmitted(value);
    setSubmissions((count) => count + 1);
  }
  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-sm">
      <FieldGroup>
        <form.Field
          name="teams"
          validators={{
            onSubmit: ({ value }) => {
              const result = schema.shape.teams.safeParse(value);
              return result.success ? undefined : result.error.issues[0]?.message;
            },
          }}
        >
          {(field) => {
            const isInvalid = !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel
                  id="multi-select-tanstack-form-label"
                  htmlFor="multi-select-tanstack-form"
                >
                  Teams
                </FieldLabel>
                <MultiSelectRoot
                  options={options}
                  name={field.name}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  invalid={isInvalid}
                >
                  <MultiSelectChips>
                    <MultiSelectChipList />
                    <MultiSelectInput
                      id="multi-select-tanstack-form"
                      ref={controlRef}
                      aria-labelledby="multi-select-tanstack-form-label"
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid
                          ? 'multi-select-tanstack-form-description multi-select-tanstack-form-error'
                          : 'multi-select-tanstack-form-description'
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
                <FieldDescription id="multi-select-tanstack-form-description">
                  Select between one and three teams.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="multi-select-tanstack-form-error"
                    errors={field.state.meta.errors.map((error) =>
                      typeof error === 'string' ? { message: error } : error
                    )}
                  />
                )}
              </Field>
            );
          }}
        </form.Field>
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
