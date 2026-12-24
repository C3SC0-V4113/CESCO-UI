'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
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
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { attachments: [] },
    mode: 'onTouched',
  });
  return (
    <form
      onSubmit={(event) => {
        void form.handleSubmit(record, clear)(event);
      }}
      onReset={() => form.reset()}
      noValidate
      className="w-full max-w-sm"
    >
      <FieldGroup>
        <Controller
          name="attachments"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel id="file-dropzone-react-hook-form-label">Attachments</FieldLabel>
              <FileDropzone
                multiple
                maxFiles={3}
                value={field.value}
                onValueChange={field.onChange}
              >
                <FileDropzoneArea aria-labelledby="file-dropzone-react-hook-form-label">
                  <FileDropzonePrompt />
                  <FileDropzoneTrigger
                    ref={field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'file-dropzone-react-hook-form-description file-dropzone-react-hook-form-error'
                        : 'file-dropzone-react-hook-form-description'
                    }
                  />
                  <FileDropzoneHint />
                </FileDropzoneArea>
                <FileDropzoneErrors />
                <FileDropzoneList />
                <FileDropzoneStatus />
              </FileDropzone>
              <FieldDescription id="file-dropzone-react-hook-form-description">
                Attach one to three files.
              </FieldDescription>
              {fieldState.invalid && (
                <FieldError id="file-dropzone-react-hook-form-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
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
