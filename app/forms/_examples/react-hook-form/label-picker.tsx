'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { labels: [] as string[] },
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
          name="labels"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel
                id="label-picker-react-hook-form-label"
                htmlFor="label-picker-react-hook-form"
              >
                Labels
              </FieldLabel>
              <LabelPickerRoot
                options={options}
                onCreate={createLabel}
                name={field.name}
                value={field.value}
                onValueChange={field.onChange}
                invalid={fieldState.invalid}
              >
                <LabelPickerChips>
                  <LabelPickerChipList />
                  <LabelPickerInput
                    ref={field.ref}
                    id="label-picker-react-hook-form"
                    aria-labelledby="label-picker-react-hook-form-label"
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'label-picker-react-hook-form-description label-picker-react-hook-form-error'
                        : 'label-picker-react-hook-form-description'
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
              <FieldDescription id="label-picker-react-hook-form-description">
                Select between one and three labels.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="label-picker-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <SubmissionStatus result={result} count={count}>
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
