'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  LabelPickerChipList,
  LabelPickerChips,
  LabelPickerContent,
  LabelPickerCreateDialog,
  LabelPickerCreateTrigger,
  LabelPickerEmpty,
  LabelPickerInput,
  LabelPickerList,
  LabelPickerRoot,
  type Label,
  type LabelDraft,
} from '@/registry/bases/base/label-picker/label-picker';

import type { FormEvent } from 'react';

const initialLabels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'destructive' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
  { id: 'docs', name: 'Documentation', color: { token: 'chart-4' } },
  { id: 'chore', name: 'Chore', color: { token: 'chart-5' } },
];

const schema = z.object({
  labels: z
    .array(z.string())
    .min(1, 'Select at least one label.')
    .max(3, 'Select at most three labels.'),
});

export default function FormExample() {
  const [options, setOptions] = useState(initialLabels);
  // Stands in for a request that stores the label and returns it with its id.
  function createLabel(draft: LabelDraft) {
    const label = { ...draft, id: `label-${draft.name.toLowerCase()}` };
    setOptions((current) => [...current, label]);
    return label;
  }
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { labels: [] as string[] },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => record(value),
    onSubmitInvalid: () => {
      clear();
      controlRef.current?.focus();
    },
  });
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void form.handleSubmit();
  }
  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-sm">
      <FieldGroup>
        <form.Field
          name="labels"
          validators={{
            onSubmit: ({ value }) => {
              const result = schema.shape.labels.safeParse(value);
              return result.success ? undefined : result.error.issues[0]?.message;
            },
          }}
        >
          {(field) => {
            const isInvalid = !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel
                  id="label-picker-tanstack-form-label"
                  htmlFor="label-picker-tanstack-form"
                >
                  Labels
                </FieldLabel>
                <LabelPickerRoot
                  options={options}
                  onCreate={createLabel}
                  name={field.name}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  invalid={isInvalid}
                >
                  <LabelPickerChips>
                    <LabelPickerChipList />
                    <LabelPickerInput
                      id="label-picker-tanstack-form"
                      ref={controlRef}
                      aria-labelledby="label-picker-tanstack-form-label"
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid
                          ? 'label-picker-tanstack-form-description label-picker-tanstack-form-error'
                          : 'label-picker-tanstack-form-description'
                      }
                    />
                  </LabelPickerChips>
                  <LabelPickerContent>
                    <LabelPickerEmpty />
                    <LabelPickerList />
                  </LabelPickerContent>
                  <LabelPickerCreateTrigger />
                  <LabelPickerCreateDialog />
                </LabelPickerRoot>
                <FieldDescription id="label-picker-tanstack-form-description">
                  Select between one and three labels.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="label-picker-tanstack-form-error"
                    errors={field.state.meta.errors.map((error) =>
                      typeof error === 'string' ? { message: error } : error
                    )}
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
