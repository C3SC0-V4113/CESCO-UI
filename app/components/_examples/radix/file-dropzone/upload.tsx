'use client';

import { useEffect, useState } from 'react';

import {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneErrors,
  FileDropzoneHint,
  FileDropzoneItem,
  FileDropzoneList,
  FileDropzonePrompt,
  FileDropzoneProgress,
  FileDropzoneRemove,
  FileDropzoneStatus,
  FileDropzoneTrigger,
  useFileDropzone,
} from '@/registry/bases/radix/file-dropzone/file-dropzone';

// Uploads belong to your app. This stand-in advances a number per entry id; replace it with your
// own request and report its progress the same way.
function UploadList() {
  const { entries } = useFileDropzone();
  const [progress, setProgress] = useState<Record<string, number>>({});
  const isUploading = entries.some(({ id }) => (progress[id] ?? 0) < 100);
  useEffect(() => {
    // Nothing to advance once every file is done.
    if (!isUploading) return;
    const timer = setInterval(() => {
      setProgress((current) => {
        const next = { ...current };
        for (const { id } of entries) next[id] = Math.min(100, (next[id] ?? 0) + 10);
        return next;
      });
    }, 500);
    return () => clearInterval(timer);
  }, [entries, isUploading]);

  return (
    <FileDropzoneList>
      {(entry) => {
        const value = progress[entry.id] ?? 0;
        return (
          <FileDropzoneItem
            key={entry.id}
            entry={entry}
            state={value < 100 ? 'uploading' : 'done'}
            description={value < 100 ? `Uploading ${value}%` : 'Uploaded'}
          >
            <FileDropzoneRemove />
            {value < 100 && <FileDropzoneProgress value={value} />}
          </FileDropzoneItem>
        );
      }}
    </FileDropzoneList>
  );
}

export default function FileDropzoneUploadExample() {
  return (
    <FileDropzone multiple className="max-w-md">
      <FileDropzoneArea>
        <FileDropzonePrompt />
        <FileDropzoneTrigger />
        <FileDropzoneHint />
      </FileDropzoneArea>
      <FileDropzoneErrors />
      <UploadList />
      <FileDropzoneStatus />
    </FileDropzone>
  );
}
