import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ComponentBase } from '../_components/types';

export function readExampleSource(base: ComponentBase, name: string, file: string) {
  const exampleRoot = resolve(process.cwd(), 'app/components/_examples');
  const source = readFileSync(resolve(exampleRoot, base, name, file), 'utf8');

  return source
    .replaceAll(`@/registry/bases/${base}/${name}/${name}`, `@/components/${name}`)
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

  return source.replaceAll(`@/registry/bases/base/${name}/${name}`, `@/components/${name}`).trim();
}

export function readRegistrySource(file: string) {
  return readFileSync(resolve(process.cwd(), file), 'utf8').trim();
}
