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

export default function FileDropzoneDefaultExample() {
  return (
    <FileDropzone multiple className="max-w-md">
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
