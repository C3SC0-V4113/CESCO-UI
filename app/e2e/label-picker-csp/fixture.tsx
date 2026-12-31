'use client';

import * as Aria from '@/registry/bases/aria/label-picker/label-picker';
import * as Base from '@/registry/bases/base/label-picker/label-picker';
import * as Radix from '@/registry/bases/radix/label-picker/label-picker';
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

const bases = [
  { id: 'base', label: 'Base UI', api: Base },
  { id: 'radix', label: 'Radix', api: Radix },
  { id: 'aria', label: 'React Aria', api: Aria },
] as const;

export function LabelPickerCspClient() {
  const hydrated = useHydrated();
  return (
    <div data-e2e-hydrated={hydrated}>
      {bases.map(({ id, label, api }) => (
        <section key={id} aria-label={`${label} colors`} data-testid={`${id}-csp`}>
          <api.LabelColorPicker defaultValue={{ token: 'chart-2' }}>
            <api.LabelColorCustom />
          </api.LabelColorPicker>
          <span data-testid={`${id}-hex-swatch`}>
            <api.LabelSwatch color={{ hex: '#3b82f6' }} />
          </span>
        </section>
      ))}
    </div>
  );
}
