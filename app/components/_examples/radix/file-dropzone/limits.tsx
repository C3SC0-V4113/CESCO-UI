'use client';

import {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneErrors,
  FileDropzoneHint,
  FileDropzoneList,
  FileDropzonePrompt,
  FileDropzoneStatus,
  FileDropzoneTrigger,
} from '@/registry/bases/radix/file-dropzone/file-dropzone';

export default function FileDropzoneLimitsExample() {
  return (
    <FileDropzone
      multiple
      accept="image/*,.pdf"
      maxSize={2_000_000}
      maxFiles={3}
      className="max-w-md"
    >
      <FileDropzoneArea>
        <FileDropzonePrompt />
        <FileDropzoneTrigger />
        <FileDropzoneHint />
      </FileDropzoneArea>
      <FileDropzoneErrors />
      <FileDropzoneList />
      <FileDropzoneStatus />
    </FileDropzone>
  );
}
