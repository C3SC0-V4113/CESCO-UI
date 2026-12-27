import { notFound } from 'next/navigation';

import { LabelBadge } from '@/registry/shared/components/label-badge';

import { LabelPickerCspClient } from './fixture';

// Served with `style-src 'self'` (see next.config.ts): an inline style attribute is blocked here.
export default function LabelPickerCspPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <>
      <section aria-label="Server rendered badges" data-testid="server-badges">
        <LabelBadge label={{ name: 'Palette', color: { token: 'chart-1' } }} />
        <LabelBadge label={{ name: 'Primary', color: { token: 'primary' } }} />
        <LabelBadge label={{ name: 'Destructive', color: { token: 'destructive' } }} />
      </section>
      <LabelPickerCspClient />
    </>
  );
}
