'use client';

import {
  Field as FormischField,
  handleSubmit,
  isValid,
  reset,
  useForm,
  type SubmitEventHandler,
} from '@formisch/react';
import { useRef } from 'react';
import * as v from 'valibot';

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

const schema = v.object({
  attachments: v.pipe(
    v.array(v.file()),
    v.minLength(1, 'Attach at least one file.'),
    v.maxLength(3, 'Attach up to 3 files.')
  ),
});

export default function FormExample() {
  const { result, count, record, clear } = useSubmissionResult<v.InferOutput<typeof schema>>();
  const controlRef = useRef<HTMLButtonElement>(null);
  const form = useForm({ schema, initialInput: { attachments: [] } });
  // The handler takes the event too, so handleSubmit returns an event handler that prevents the
  // default submission itself.
  const onValid: SubmitEventHandler<typeof schema> = (output) => record(output);
  const submit = handleSubmit(form, onValid);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        clear();
        // Formisch focuses registered inputs, so the visible Browse button is focused here.
        submit(event)
          .then(() => {
            if (!isValid(form)) controlRef.current?.focus();
          })
          .catch(() => undefined);
      }}
      onReset={() => reset(form)}
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <FormischField of={form} path={['attachments']}>
          {(field) => (
            <Field data-invalid={field.errors !== null}>
              <FieldLabel id="file-dropzone-formisch-label">Attachments</FieldLabel>
              <FileDropzone
                multiple
                maxFiles={3}
                value={field.input}
                onValueChange={field.onChange}
              >
                <FileDropzoneArea aria-labelledby="file-dropzone-formisch-label">
                  <FileDropzonePrompt />
                  <FileDropzoneTrigger
                    ref={controlRef}
                    aria-invalid={field.errors !== null}
                    aria-describedby={
                      field.errors !== null
                        ? 'file-dropzone-formisch-description file-dropzone-formisch-error'
                        : 'file-dropzone-formisch-description'
                    }
                  />
                  <FileDropzoneHint />
                </FileDropzoneArea>
                <FileDropzoneErrors />
                <FileDropzoneList />
                <FileDropzoneStatus />
              </FileDropzone>
              <FieldDescription id="file-dropzone-formisch-description">
                Attach one to three files.
              </FieldDescription>
              {field.errors !== null && (
                <FieldError
                  id="file-dropzone-formisch-error"
                  errors={field.errors?.map((message) => ({ message }))}
                />
              )}
            </Field>
          )}
        </FormischField>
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
