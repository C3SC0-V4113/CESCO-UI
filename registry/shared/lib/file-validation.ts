export type FileRejectionReason = 'too-many-files' | 'file-too-large' | 'file-invalid-type';

export interface FileRejection {
  /** Unique per rejection, so a list of rejections can be keyed. */
  id: string;
  file: File;
  reasons: FileRejectionReason[];
}

export interface FileValidationOptions {
  /** Comma-separated `accept` tokens: `.pdf`, `image/png` or `image/*`. */
  accept?: string;
  /** Largest allowed size of one file, in bytes. */
  maxSize?: number;
  /** Largest allowed number of files in the value. */
  maxFiles?: number;
  /** Whether more than one file can be held. A single slot is replaced, never extended. */
  multiple?: boolean;
}

/** Splits an `accept` string into lowercase tokens, like the HTML `accept` attribute does. */
export function parseAccept(accept: string | undefined): string[] {
  if (!accept) return [];
  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/** Whether `file` matches any `accept` token. No tokens accept everything. */
export function matchesAccept(file: File, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true;
  const name = file.name.toLowerCase();
  // MIME parameters (`text/plain;charset=utf-8`) never take part in the comparison.
  const type = file.type.split(';')[0].trim().toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

export interface FileIntake {
  /** The value after the intake. Equal to the previous value when nothing was accepted. */
  next: File[];
  /** Candidates that took a slot, in order. */
  accepted: File[];
  rejections: FileRejection[];
}

/**
 * Applies the type, size and capacity rules to a batch of candidates.
 *
 * Type and size are checked first, so an invalid file never takes a slot from a valid sibling.
 * Multiple mode appends valid files in order up to the remaining capacity. Single mode replaces
 * the current file with the first valid candidate and rejects the rest. When nothing is valid,
 * the previous value is kept.
 */
let rejectionCounter = 0;
const rejectionId = () => `rejection-${++rejectionCounter}`;

export function intakeFiles(
  current: readonly File[],
  candidates: readonly File[],
  { accept, maxSize, maxFiles, multiple = false }: FileValidationOptions
): FileIntake {
  const tokens = parseAccept(accept);
  const rejections: FileRejection[] = [];
  const valid: File[] = [];
  for (const file of candidates) {
    const reasons: FileRejectionReason[] = [];
    if (!matchesAccept(file, tokens)) reasons.push('file-invalid-type');
    if (maxSize !== undefined && file.size > maxSize) reasons.push('file-too-large');
    if (reasons.length > 0) rejections.push({ id: rejectionId(), file, reasons });
    else valid.push(file);
  }
  const capacity = multiple
    ? Math.max(0, (maxFiles ?? Number.POSITIVE_INFINITY) - current.length)
    : 1;
  const accepted = valid.slice(0, capacity);
  for (const file of valid.slice(capacity)) {
    rejections.push({ id: rejectionId(), file, reasons: ['too-many-files'] });
  }
  if (accepted.length === 0) return { next: [...current], accepted, rejections };
  return { next: multiple ? [...current, ...accepted] : accepted, accepted, rejections };
}

const SIZE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/** Formats bytes with decimal units (1 MB is 1,000,000 bytes), matching what file managers show. */
export function formatFileSize(bytes: number, locale?: string | string[]): string {
  const exponent =
    bytes > 0 ? Math.min(Math.floor(Math.log10(bytes) / 3), SIZE_UNITS.length - 1) : 0;
  const value = bytes / 1000 ** exponent;
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: SIZE_UNITS[exponent],
    unitDisplay: 'short',
    maximumFractionDigits: exponent === 0 ? 0 : 1,
  }).format(value);
}

/**
 * Replaces the files of a native file input. Returns false when the browser cannot construct a
 * `DataTransfer` or does not accept it as `input.files`, so callers can report the unsupported path.
 */
export function assignInputFiles(input: HTMLInputElement, files: readonly File[]): boolean {
  if (typeof DataTransfer === 'undefined') return false;
  try {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    input.files = transfer.files;
    return input.files?.length === files.length;
  } catch {
    return false;
  }
}

/** Collects the files of a native drop, skipping directories that the browser can detect. */
export function filesFromDataTransfer(data: DataTransfer): File[] {
  const files: File[] = [];
  if (data.items && data.items.length > 0) {
    for (const item of Array.from(data.items)) {
      if (item.kind !== 'file') continue;
      const entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;
      if (entry?.isDirectory) continue;
      const file = item.getAsFile();
      if (file) files.push(file);
    }
    return files;
  }
  return Array.from(data.files ?? []);
}

/** Whether a drag carries files, as opposed to text or links. */
export function isFileDrag(data: DataTransfer | null): boolean {
  return data !== null && Array.from(data.types ?? []).includes('Files');
}
