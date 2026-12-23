import { notFound } from 'next/navigation';

import FileDropzoneDefaultExample from '@/app/components/_examples/radix/file-dropzone/default';
import {
  FileDropzone,
  FileDropzoneArea,
  FileDropzonePrompt,
  FileDropzoneTrigger,
} from '@/registry/bases/radix/file-dropzone/file-dropzone';

// A bare page for the reflow, forced-colors and disabled checks, so only the dropzone decides the width.
export default function FileDropzoneE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="flex flex-col gap-8 p-4">
      <FileDropzoneDefaultExample />
      <FileDropzone disabled className="max-w-md">
        <FileDropzoneArea aria-label="Disabled upload">
          <FileDropzonePrompt />
          <FileDropzoneTrigger />
        </FileDropzoneArea>
      </FileDropzone>
    </main>
  );
}
