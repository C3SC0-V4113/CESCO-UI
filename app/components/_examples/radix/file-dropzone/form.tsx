'use client';

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneErrors,
  FileDropzoneHint,
  FileDropzoneInput,
  FileDropzoneList,
  FileDropzonePrompt,
  FileDropzoneStatus,
  FileDropzoneTrigger,
} from '@/registry/bases/radix/file-dropzone/file-dropzone';

export default function FileDropzoneFormExample() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const files = new FormData(event.currentTarget).getAll('attachments');
    setSubmitted(files.map((file) => (file instanceof File ? file.name : '')).join(', '));
  };
  return (
    <form
      onSubmit={handleSubmit}
      onReset={() => setSubmitted(null)}
      className="flex max-w-md flex-col gap-3"
    >
      <FileDropzone multiple maxFiles={3}>
        <FileDropzoneArea>
          <FileDropzonePrompt />
          <FileDropzoneTrigger />
          <FileDropzoneHint />
        </FileDropzoneArea>
        {/* The hidden input mirrors the files, so a native submit posts them as "attachments". */}
        <FileDropzoneInput name="attachments" />
        <FileDropzoneErrors />
        <FileDropzoneList />
        <FileDropzoneStatus />
      </FileDropzone>
      <div className="flex gap-2">
        <Button type="submit">Submit</Button>
        <Button type="reset" variant="outline">
          Reset
        </Button>
      </div>
      {submitted !== null && <p role="status">Submitted: {submitted || 'no files'}</p>}
    </form>
  );
}
