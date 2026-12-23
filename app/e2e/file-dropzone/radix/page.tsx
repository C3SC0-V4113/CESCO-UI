import { notFound } from 'next/navigation';

import FileDropzoneDefaultExample from '@/app/components/_examples/radix/file-dropzone/default';
import {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneInput,
  FileDropzoneList,
  FileDropzonePrompt,
  FileDropzoneTrigger,
} from '@/registry/bases/radix/file-dropzone/file-dropzone';
import { Button } from '@/registry/bases/radix/ui/button';

// A bare page for the reflow, forced-colors and disabled checks, so only the dropzone decides the width.
export default function FileDropzoneE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="flex flex-col gap-8 p-4">
      <FileDropzoneDefaultExample />
      <section aria-label="External form" className="flex max-w-md flex-col gap-3">
        <FileDropzone multiple>
          <FileDropzoneArea aria-label="External upload">
            <FileDropzonePrompt />
            <FileDropzoneTrigger />
          </FileDropzoneArea>
          {/* The input belongs to a form elsewhere on the page through its id. */}
          <FileDropzoneInput name="far" form="external-form" />
          <FileDropzoneList />
        </FileDropzone>
        <form id="external-form">
          <Button type="reset">Reset external</Button>
        </form>
      </section>
      <FileDropzone disabled className="max-w-md">
        <FileDropzoneArea aria-label="Disabled upload">
          <FileDropzonePrompt />
          <FileDropzoneTrigger />
        </FileDropzoneArea>
      </FileDropzone>
    </main>
  );
}
