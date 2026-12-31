import { notFound } from 'next/navigation';

import { LabelPickerDialogE2EFixture } from './fixture';

export default function LabelPickerDialogE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return <LabelPickerDialogE2EFixture />;
}
