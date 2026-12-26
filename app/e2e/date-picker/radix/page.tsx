import { notFound } from 'next/navigation';

import DatePickerPresetsExample from '@/app/components/_examples/radix/date-picker/presets';

// A bare page for the reflow check, so only the picker decides the width.
export default function DatePickerE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="p-4">
      <DatePickerPresetsExample />
    </main>
  );
}
