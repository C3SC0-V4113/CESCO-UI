import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ComponentBase } from '../_components/types';

export const SUBMISSION_HELPER_SOURCE_PATH = 'app/forms/_components/submission-result.tsx';
export const SUBMISSION_HELPER_INSTALL_PATH = 'components/submission-result.tsx';
const SUBMISSION_HELPER_PRIVATE_IMPORT = '@/app/forms/_components/submission-result';
const SUBMISSION_HELPER_READER_IMPORT = '@/components/submission-result';

/** Matches an import of a registry item entry (`bases/<base>/<item>/<item>`), such as number-field. */
function registryItemImport(base: ComponentBase) {
  return new RegExp(`@/registry/bases/${base}/([\\w-]+)/\\1(?=')`, 'g');
}

/** Matches an import of a shared-only item, which installs as `@/components/<item>`. */
const SHARED_COMPONENT_IMPORT =
  /@\/registry\/shared\/components\/(truncated-text(?:-static)?|marquee)(?=')/g;

/** Matches an import of a shared lib file, which installs as `@/lib/<file>`. */
const SHARED_LIB_IMPORT =
  /@\/registry\/shared\/lib\/(date-iso|date-intl|date-presets|date-range-presets)(?=')/g;

export function readExampleSource(base: ComponentBase, name: string, file: string) {
  const exampleRoot = resolve(process.cwd(), 'app/components/_examples');
  const source = readFileSync(resolve(exampleRoot, base, name, file), 'utf8');

  return source
    .replace(registryItemImport(base), '@/components/$1')
    .replaceAll(`@/registry/bases/${base}/ui/`, '@/components/ui/')
    .replaceAll(SHARED_COMPONENT_IMPORT, '@/components/$1')
    .replaceAll(SHARED_LIB_IMPORT, '@/lib/$1')
    .trim();
}

export function readFormExampleSource(
  library: 'react-hook-form' | 'tanstack-form' | 'formisch',
  name: string
) {
  const source = readFileSync(
    resolve(process.cwd(), 'app/forms/_examples', library, `${name}.tsx`),
    'utf8'
  );

  return source
    .replace(registryItemImport('base'), '@/components/$1')
    .replaceAll(SUBMISSION_HELPER_PRIVATE_IMPORT, SUBMISSION_HELPER_READER_IMPORT)
    .trim();
}

export function readSourceFile(file: string) {
  return readFileSync(resolve(process.cwd(), file), 'utf8').trim();
}
