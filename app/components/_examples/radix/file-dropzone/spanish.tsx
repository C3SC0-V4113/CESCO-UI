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

const size = new Intl.NumberFormat('es-ES', { style: 'unit', unit: 'megabyte' });

export default function FileDropzoneSpanishExample() {
  return (
    <FileDropzone
      multiple
      maxSize={2_000_000}
      labels={{
        area: 'Subida de archivos',
        drop: 'Arrastra archivos aquí, o',
        dropActive: 'Suelta para añadir los archivos',
        browse: 'Elegir archivos',
        list: 'Archivos elegidos',
        remove: (name) => `Quitar ${name}`,
        formatSize: (bytes) => size.format(bytes / 1_000_000),
        hint: ({ maxSize, formatSize }) => `Hasta ${formatSize(maxSize ?? 0)} por archivo.`,
        added: (count) => `${count} ${count === 1 ? 'archivo añadido' : 'archivos añadidos'}`,
        removed: (name, remaining) => `${name} quitado, quedan ${remaining}`,
        rejected: (name, reasons) => `${name} no se añadió: ${reasons.join('; ')}.`,
        reasons: {
          tooLarge: ({ maxSize, formatSize }) => `supera ${formatSize(maxSize ?? 0)}`,
        },
      }}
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
