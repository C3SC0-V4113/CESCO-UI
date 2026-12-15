'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import { useState } from 'react';
import * as v from 'valibot';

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

const schema = v.object({
  teams: v.pipe(
    v.array(v.string()),
    v.minLength(1, 'Select at least one team.'),
    v.maxLength(3, 'Select at most three teams.')
  ),
});

export default function FormExample() {
  const [submissions, setSubmissions] = useState(0);
  const [submitted, setSubmitted] = useState<v.InferOutput<typeof schema> | null>(null);
  const form = useForm({ schema, initialInput: { teams: [] as string[] } });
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
        <FormischField of={form} path={['teams']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel id="multi-select-formisch-label" htmlFor="multi-select-formisch">
                Teams
              </FieldLabel>
              <MultiSelectRoot
                options={options}
                name={field.props.name}
                value={field.input}
                onValueChange={field.onChange}
                invalid={field.errors !== null}
              >
                <MultiSelectChips>
                  <MultiSelectChipList />
                  <MultiSelectInput
                    ref={field.props.ref}
                    id="multi-select-formisch"
                    aria-labelledby="multi-select-formisch-label"
                    onBlur={field.props.onBlur}
                    aria-invalid={field.errors !== null}
                    aria-describedby={
                      field.errors !== null
                        ? 'multi-select-formisch-description multi-select-formisch-error'
                        : 'multi-select-formisch-description'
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
              <FieldDescription id="multi-select-formisch-description">
                Select between one and three teams.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="multi-select-formisch-error"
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
            <pre>{JSON.stringify(submitted, null, 2)}</pre>
          </figure>
        )}
      </FieldGroup>
    </Form>
  );
}
