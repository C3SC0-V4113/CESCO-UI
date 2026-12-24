import { notFound } from 'next/navigation';

import { PagingFixtures } from './fixture';

export default function MultiSelectPagingPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return <PagingFixtures />;
}
