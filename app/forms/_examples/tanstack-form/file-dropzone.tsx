'use client';

import { useForm } from '@tanstack/react-form';
import { useRef, type FormEvent } from 'react';
import { z } from 'zod';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneErrors,
  FileDropzoneHint,
  FileDropzoneList,
  FileDropzonePrompt,
  FileDropzoneStatus,
  FileDropzoneTrigger,
} from '@/registry/bases/base/file-dropzone/file-dropzone';

const schema = z.object({
  attachments: z
    .array(z.instanceof(File))
    .min(1, 'Attach at least one file.')
    .max(3, 'Attach up to 3 files.'),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<z.infer<typeof schema>>();
  const controlRef = useRef<HTMLButtonElement>(null);
  const form = useForm({
    defaultValues: { attachments: [] as File[] },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => record(schema.parse(value)),
    onSubmitInvalid: () => {
      clear();
      controlRef.current?.focus();
    },
  });
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void form.handleSubmit();
  };
  return (
    <form
      onSubmit={handleSubmit}
      onReset={() => form.reset()}
      noValidate
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <form.Field name="attachments">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel id="file-dropzone-tanstack-form-label">Attachments</FieldLabel>
                <FileDropzone
                  multiple
                  maxFiles={3}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                >
                  <FileDropzoneArea aria-labelledby="file-dropzone-tanstack-form-label">
                    <FileDropzonePrompt />
                    <FileDropzoneTrigger
                      ref={controlRef}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid
                          ? 'file-dropzone-tanstack-form-description file-dropzone-tanstack-form-error'
                          : 'file-dropzone-tanstack-form-description'
                      }
                    />
                    <FileDropzoneHint />
                  </FileDropzoneArea>
                  <FileDropzoneErrors />
                  <FileDropzoneList />
                  <FileDropzoneStatus />
                </FileDropzone>
                <FieldDescription id="file-dropzone-tanstack-form-description">
                  Attach one to three files.
                </FieldDescription>
                {isInvalid && (
                  <FieldError
                    id="file-dropzone-tanstack-form-error"
                    errors={field.state.meta.errors}
                  />
                )}
              </Field>
            );
          }}
        </form.Field>
        <SubmissionStatus
          result={result}
          count={count}
          format={(value) => `Submitted ${value.attachments.map((file) => file.name).join(', ')}`}
        >
          <Button type="submit">Submit</Button>
        </SubmissionStatus>
      </FieldGroup>
    </form>
  );
}
