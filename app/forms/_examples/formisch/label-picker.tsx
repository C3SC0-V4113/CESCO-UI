'use client';

import { Field as FormischField, Form, useForm } from '@formisch/react';
import { useState } from 'react';
import * as v from 'valibot';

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

const schema = v.object({
  labels: v.pipe(
    v.array(v.string()),
    v.minLength(1, 'Select at least one label.'),
    v.maxLength(3, 'Select at most three labels.')
  ),
});

export default function FormExample() {
  const [options, setOptions] = useState(initialLabels);
  // Stands in for a request that stores the label and returns it with its id.
  function createLabel(draft: LabelDraft) {
    const label = { ...draft, id: `label-${draft.name.toLowerCase()}` };
    setOptions((current) => [...current, label]);
    return label;
  }
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const form = useForm({ schema, initialInput: { labels: [] as string[] } });
  return (
    <Form
      of={form}
      onSubmit={record}
      // Formisch has no invalid-submit callback, so clear the previous result when any submit starts.
      onSubmitCapture={clear}
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <FormischField of={form} path={['labels']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel id="label-picker-formisch-label" htmlFor="label-picker-formisch">
                Labels
              </FieldLabel>
              <LabelPickerRoot
                options={options}
                onCreate={createLabel}
                name={field.props.name}
                value={field.input}
                onValueChange={field.onChange}
                invalid={field.errors !== null}
              >
                <LabelPickerChips>
                  <LabelPickerChipList />
                  <LabelPickerInput
                    ref={field.props.ref}
                    id="label-picker-formisch"
                    aria-labelledby="label-picker-formisch-label"
                    onBlur={field.props.onBlur}
                    aria-invalid={field.errors !== null}
                    aria-describedby={
                      field.errors !== null
                        ? 'label-picker-formisch-description label-picker-formisch-error'
                        : 'label-picker-formisch-description'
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
              <FieldDescription id="label-picker-formisch-description">
                Select between one and three labels.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="label-picker-formisch-error"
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
