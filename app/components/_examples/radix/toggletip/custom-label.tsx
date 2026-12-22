'use client';

import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';

export default function CustomLabelExample() {
  return (
    <Toggletip delay={400} closeDelay={300}>
      <ToggletipTrigger label="Acerca del código postal" />
      <ToggletipContent side="right" align="start">
        Usa el código de cinco dígitos de tu dirección de envío.
      </ToggletipContent>
    </Toggletip>
  );
}
