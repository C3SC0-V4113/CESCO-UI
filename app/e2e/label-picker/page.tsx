import { notFound } from 'next/navigation';

import { LabelPickerE2EFixture } from './fixture';

export default function LabelPickerE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return <LabelPickerE2EFixture />;
}
