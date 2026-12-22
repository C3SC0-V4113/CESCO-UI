'use client';

import { CopyButton } from '@/registry/bases/radix/copy-button/copy-button';

export default function CustomLabelsExample() {
  return (
    <CopyButton
      value="https://ui.cescovalle.com"
      labels={{ copy: 'Copiar enlace', copied: 'Enlace copiado', failed: 'No se pudo copiar' }}
    />
  );
}
