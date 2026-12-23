import { formatFileSize, parseAccept } from '@/registry/shared/lib/file-validation';

import type { FileDropzoneLabels } from '@/registry/shared/components/file-dropzone';

const plural = (count: number, one: string, other: string) => (count === 1 ? one : other);

/** The English default of every generated string. */
export const defaultFileDropzoneLabels: FileDropzoneLabels = {
  area: 'File upload',
  drop: 'Drag files here, or',
  dropActive: 'Drop to add files',
  browse: 'Browse files',
  list: 'Selected files',
  remove: (name) => `Remove ${name}`,
  progress: (name) => `Upload progress for ${name}`,
  formatSize: (bytes) => formatFileSize(bytes),
  hint: ({ accept, maxSize, maxFiles, multiple, formatSize }) =>
    [
      accept ? `Accepted: ${parseAccept(accept).join(', ')}.` : null,
      maxSize === undefined ? null : `Up to ${formatSize(maxSize)}${multiple ? ' each' : ''}.`,
      multiple && maxFiles !== undefined ? `Up to ${maxFiles} files.` : null,
    ]
      .filter(Boolean)
      .join(' '),
  added: (count, names) =>
    count === 1 ? `${names[0]} added` : `${count} files added: ${names.join(', ')}`,
  removed: (name, remaining) =>
    `${name} removed, ${remaining} ${plural(remaining, 'file', 'files')} remaining`,
  rejected: (name, reasons) => `${name} was not added: ${reasons.join('; ')}.`,
  reasons: {
    tooMany: ({ maxFiles, multiple }) =>
      multiple && maxFiles !== undefined
        ? `only ${maxFiles} ${plural(maxFiles, 'file', 'files')} can be added`
        : 'only one file can be added, so remove the current one first',
    tooLarge: ({ maxSize, formatSize }) =>
      `the file is larger than ${formatSize(maxSize ?? 0)}, so choose a smaller one`,
    invalidType: ({ accept }) =>
      `the file type is not allowed, so choose one of ${parseAccept(accept).join(', ')}`,
  },
};

/** Joins `aria-describedby` ids, skipping empty ones. */
export const mergeDescribedBy = (...ids: (string | undefined | false)[]) =>
  ids.filter(Boolean).join(' ') || undefined;

/** The shared look of the drop surface. */
export const fileDropzoneAreaClassName =
  'relative flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 p-6 text-center text-sm text-muted-foreground data-dragging:border-solid data-dragging:border-ring data-dragging:bg-muted data-dragging:text-foreground data-disabled:opacity-50 data-focus-visible:border-ring data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-ring forced-colors:data-dragging:outline-2 forced-colors:data-dragging:outline-offset-2';
