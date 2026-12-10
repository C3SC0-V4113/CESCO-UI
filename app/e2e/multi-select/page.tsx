import { notFound } from 'next/navigation';

import { MultiSelectE2EFixture } from './fixture';

export default function MultiSelectE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return <MultiSelectE2EFixture />;
}
