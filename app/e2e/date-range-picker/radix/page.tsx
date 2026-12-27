import { notFound } from 'next/navigation';

import DateRangePickerMinMaxExample from '@/app/components/_examples/radix/date-range-picker/min-max';

// A bare page for the reflow check, so only the picker decides the width.
export default function DateRangePickerE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="p-4">
      <DateRangePickerMinMaxExample />
    </main>
  );
}
